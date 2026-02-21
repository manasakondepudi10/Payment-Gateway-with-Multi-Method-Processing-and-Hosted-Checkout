const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 8000;
const DATABASE_PATH = process.env.DATABASE_PATH || '/app/database.db';

// Middleware
app.use(cors());
app.use(express.json());

// ============================================================================
// DATABASE INITIALIZATION
// ============================================================================

const db = new sqlite3.Database(DATABASE_PATH, (err) => {
  if (err) {
    console.error('Database connection error:', err);
  } else {
    console.log('Connected to SQLite database');
    initDB();
  }
});

function initDB() {
  db.serialize(() => {
    // Merchants Table
    db.run(`
      CREATE TABLE IF NOT EXISTS merchants (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        api_key TEXT UNIQUE NOT NULL,
        api_secret TEXT NOT NULL,
        name TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Orders Table
    db.run(`
      CREATE TABLE IF NOT EXISTS orders (
        id TEXT PRIMARY KEY,
        merchant_id INTEGER NOT NULL,
        amount INTEGER NOT NULL,
        status TEXT DEFAULT 'created',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (merchant_id) REFERENCES merchants(id)
      )
    `);

    // Payments Table
    db.run(`
      CREATE TABLE IF NOT EXISTS payments (
        id TEXT PRIMARY KEY,
        order_id TEXT NOT NULL,
        merchant_id INTEGER NOT NULL,
        amount INTEGER NOT NULL,
        method TEXT NOT NULL,
        vpa TEXT,
        card_last_four TEXT,
        card_network TEXT,
        status TEXT DEFAULT 'processing',
        error_code TEXT,
        error_description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (order_id) REFERENCES orders(id),
        FOREIGN KEY (merchant_id) REFERENCES merchants(id)
      )
    `);

    // Create indexes for performance
    db.run(`CREATE INDEX IF NOT EXISTS idx_orders_merchant_id ON orders(merchant_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_payments_order_id ON payments(order_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_payments_merchant_id ON payments(merchant_id)`);

    // Seed test merchant
    db.run(
      `INSERT OR IGNORE INTO merchants (api_key, api_secret, name) 
       VALUES (?, ?, ?)`,
      ['pk_test_YqZvQa7cR3kM9pL2wXnJ', 'sk_test_5tG8hJ2kL9mN3pQ6rS0u', 'Test Merchant'],
      (err) => {
        if (err) {
          console.error('Error seeding merchant:', err);
        } else {
          console.log('Test merchant seeded successfully');
          seedSampleTransactions();
        }
      }
    );
  });
}

// Seed sample transactions for demo
function seedSampleTransactions() {
  const merchantId = 1; // Test merchant ID
  const sampleOrders = [
    { id: 'order_DM5kCn9ZpYxR2Qj1', amount: 25000, status: 'completed' },
    { id: 'order_Lw8fB3mN7tG4vS5p', amount: 150000, status: 'completed' },
    { id: 'order_9hJ2Kq5Rx8tL1vM3', amount: 5000, status: 'completed' },
  ];

  const samplePayments = [
    {
      id: 'pay_Abc123XyZ456DeF7',
      orderId: 'order_DM5kCn9ZpYxR2Qj1',
      amount: 25000,
      method: 'upi',
      vpa: 'user@okaxis',
      status: 'success',
      createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'pay_Ghi789WvU012TsQr',
      orderId: 'order_Lw8fB3mN7tG4vS5p',
      amount: 150000,
      method: 'card',
      cardLastFour: '4242',
      cardNetwork: 'VISA',
      status: 'success',
      createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'pay_Jkl345Mno678PqRs',
      orderId: 'order_9hJ2Kq5Rx8tL1vM3',
      amount: 5000,
      method: 'card',
      cardLastFour: '8010',
      cardNetwork: 'MASTERCARD',
      status: 'success',
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'pay_Mno678Pqr901UvWx',
      orderId: null,
      amount: 35000,
      method: 'upi',
      vpa: 'payment@hdfc',
      status: 'failed',
      errorCode: 'INSUFFICIENT_BALANCE',
      errorDescription: 'Insufficient balance in account',
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'pay_Tuv012Wxy345ZaB1',
      orderId: null,
      amount: 75000,
      method: 'card',
      cardLastFour: '3456',
      cardNetwork: 'AMEX',
      status: 'success',
      createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    },
  ];

  // Insert sample orders
  sampleOrders.forEach((order) => {
    db.run(
      `INSERT OR IGNORE INTO orders (id, merchant_id, amount, status, created_at) 
       VALUES (?, ?, ?, ?, datetime('now', '-5 days'))`,
      [order.id, merchantId, order.amount, order.status]
    );
  });

  // Insert sample payments
  samplePayments.forEach((payment) => {
    const orderId = payment.orderId;
    db.run(
      `INSERT OR IGNORE INTO payments (id, order_id, merchant_id, amount, method, vpa, card_last_four, card_network, status, error_code, error_description, created_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        payment.id,
        orderId,
        merchantId,
        payment.amount,
        payment.method,
        payment.vpa || null,
        payment.cardLastFour || null,
        payment.cardNetwork || null,
        payment.status,
        payment.errorCode || null,
        payment.errorDescription || null,
        payment.createdAt,
      ],
      (err) => {
        if (!err) {
          console.log(`Sample payment ${payment.id} seeded successfully`);
        }
      }
    );
  });
}

// ============================================================================
// VALIDATION FUNCTIONS
// ============================================================================

/**
 * Validates VPA format using regex
 * VPA format: username@bankname
 */
function validateVPA(vpa) {
  const vpaRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/;
  return vpaRegex.test(vpa);
}

/**
 * Implements Luhn Algorithm for card validation
 */
function validateLuhn(cardNumber) {
  if (!cardNumber || !/^\d+$/.test(cardNumber)) {
    return false;
  }

  let sum = 0;
  let isEven = false;

  for (let i = cardNumber.length - 1; i >= 0; i--) {
    let digit = parseInt(cardNumber[i], 10);

    if (isEven) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    isEven = !isEven;
  }

  return sum % 10 === 0;
}

/**
 * Detects card network based on card number prefix
 */
function detectCardNetwork(cardNumber) {
  const patterns = {
    visa: /^4[0-9]{12}(?:[0-9]{3})?$/,
    mastercard: /^5[1-5][0-9]{14}$/,
    amex: /^3[47][0-9]{13}$/,
    discover: /^6(?:011|5[0-9]{2})[0-9]{12}$/,
  };

  for (const [network, pattern] of Object.entries(patterns)) {
    if (pattern.test(cardNumber)) {
      return network.toUpperCase();
    }
  }

  return null;
}

/**
 * Validates card expiry date
 * Format: MM/YY
 */
function validateExpiry(expiryString) {
  if (!expiryString || !expiryString.includes('/')) {
    return false;
  }

  const [month, year] = expiryString.split('/');
  const monthNum = parseInt(month, 10);
  const yearNum = parseInt(year, 10);

  // Validate month
  if (monthNum < 1 || monthNum > 12) {
    return false;
  }

  // Validate year (assuming 2-digit year format)
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear() % 100;
  const currentMonth = currentDate.getMonth() + 1;

  if (yearNum < currentYear || (yearNum === currentYear && monthNum < currentMonth)) {
    return false;
  }

  return true;
}

/**
 * Generates unique ID with specified format
 */
function generateId(prefix) {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = prefix + '_';
  for (let i = 0; i < 16; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  return result;
}

// ============================================================================
// AUTHENTICATION MIDDLEWARE
// ============================================================================

function authenticateAPI(req, res, next) {
  const apiKey = req.headers['x-api-key'];
  const apiSecret = req.headers['x-api-secret'];

  if (!apiKey || !apiSecret) {
    return res.status(401).json({
      code: 'AUTHENTICATION_ERROR',
      description: 'Missing X-Api-Key or X-Api-Secret headers',
    });
  }

  db.get(
    'SELECT id FROM merchants WHERE api_key = ? AND api_secret = ?',
    [apiKey, apiSecret],
    (err, row) => {
      if (err || !row) {
        return res.status(401).json({
          code: 'AUTHENTICATION_ERROR',
          description: 'Invalid API credentials',
        });
      }

      req.merchantId = row.id;
      next();
    }
  );
}

// ============================================================================
// API ENDPOINTS
// ============================================================================

/**
 * Health Check Endpoint
 */
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

/**
 * POST /api/v1/orders
 * Create a new order
 */
app.post('/api/v1/orders', authenticateAPI, (req, res) => {
  const { amount } = req.body;
  const merchantId = req.merchantId;

  // Server-side validation
  if (typeof amount !== 'number' || amount < 100) {
    return res.status(400).json({
      code: 'BAD_REQUEST_ERROR',
      description: 'Amount must be a number and at least 100',
    });
  }

  const orderId = generateId('order');

  db.run(
    'INSERT INTO orders (id, merchant_id, amount, status) VALUES (?, ?, ?, ?)',
    [orderId, merchantId, amount, 'created'],
    function (err) {
      if (err) {
        return res.status(500).json({
          code: 'INTERNAL_ERROR',
          description: 'Failed to create order',
        });
      }

      res.status(201).json({
        id: orderId,
        merchant_id: merchantId,
        amount: amount,
        status: 'created',
        created_at: new Date().toISOString(),
      });
    }
  );
});

/**
 * GET /api/v1/orders/:order_id
 * Retrieve order details
 */
app.get('/api/v1/orders/:order_id', authenticateAPI, (req, res) => {
  const { order_id } = req.params;
  const merchantId = req.merchantId;

  db.get(
    'SELECT * FROM orders WHERE id = ? AND merchant_id = ?',
    [order_id, merchantId],
    (err, row) => {
      if (err) {
        return res.status(500).json({
          code: 'INTERNAL_ERROR',
          description: 'Failed to retrieve order',
        });
      }

      if (!row) {
        return res.status(404).json({
          code: 'ORDER_NOT_FOUND',
          description: 'Order not found',
        });
      }

      res.json(row);
    }
  );
});

/**
 * POST /api/v1/payments
 * Create and process a payment
 */
app.post('/api/v1/payments', authenticateAPI, (req, res) => {
  const { order_id, method, vpa, card_number, expiry, cardholder_name } = req.body;
  const merchantId = req.merchantId;

  // Input validation
  if (!order_id || !method) {
    return res.status(400).json({
      code: 'BAD_REQUEST_ERROR',
      description: 'order_id and method are required',
    });
  }

  if (method !== 'upi' && method !== 'card') {
    return res.status(400).json({
      code: 'BAD_REQUEST_ERROR',
      description: 'method must be either "upi" or "card"',
    });
  }

  // UPI validation
  if (method === 'upi') {
    if (!vpa || !validateVPA(vpa)) {
      return res.status(400).json({
        code: 'BAD_REQUEST_ERROR',
        description: 'Invalid VPA format. Expected format: username@bankname',
      });
    }
  }

  // Card validation
  if (method === 'card') {
    if (!card_number || !expiry || !cardholder_name) {
      return res.status(400).json({
        code: 'BAD_REQUEST_ERROR',
        description: 'card_number, expiry, and cardholder_name are required for card payments',
      });
    }

    if (!validateLuhn(card_number)) {
      return res.status(400).json({
        code: 'BAD_REQUEST_ERROR',
        description: 'Invalid card number (Luhn validation failed)',
      });
    }

    if (!validateExpiry(expiry)) {
      return res.status(400).json({
        code: 'BAD_REQUEST_ERROR',
        description: 'Invalid or expired card expiry date. Format: MM/YY',
      });
    }

    const cardNetwork = detectCardNetwork(card_number);
    if (!cardNetwork) {
      return res.status(400).json({
        code: 'BAD_REQUEST_ERROR',
        description: 'Card network not supported',
      });
    }
  }

  // Verify order exists and get amount
  db.get(
    'SELECT amount FROM orders WHERE id = ? AND merchant_id = ?',
    [order_id, merchantId],
    (err, orderRow) => {
      if (err || !orderRow) {
        return res.status(404).json({
          code: 'ORDER_NOT_FOUND',
          description: 'Order not found',
        });
      }

      const paymentId = generateId('pay');
      const amount = orderRow.amount;
      const cardLastFour = method === 'card' ? card_number.slice(-4) : null;
      const cardNetwork = method === 'card' ? detectCardNetwork(card_number) : null;

      // Insert payment with 'processing' status
      db.run(
        `INSERT INTO payments (id, order_id, merchant_id, amount, method, vpa, card_last_four, card_network, status) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          paymentId,
          order_id,
          merchantId,
          amount,
          method,
          vpa || null,
          cardLastFour,
          cardNetwork || null,
          'processing',
        ],
        function (err) {
          if (err) {
            return res.status(500).json({
              code: 'INTERNAL_ERROR',
              description: 'Failed to create payment',
            });
          }

          // Simulate processing delay and random success/failure
          const testMode = process.env.TEST_MODE === 'true';
          const processingDelay = testMode
            ? parseInt(process.env.TEST_PROCESSING_DELAY, 10) || 3000
            : Math.random() * 3000 + 2000;

          setTimeout(() => {
            let success;
            if (testMode) {
              success = process.env.TEST_PAYMENT_SUCCESS !== 'false';
            } else {
              const failureRate = parseFloat(process.env.RANDOM_FAILURE_RATE) || 0.2;
              success = Math.random() > failureRate;
            }

            const finalStatus = success ? 'success' : 'failed';
            const errorCode = success ? null : 'PAYMENT_FAILED';
            const errorDescription = success ? null : 'Payment processing failed';

            db.run(
              `UPDATE payments SET status = ?, error_code = ?, error_description = ? WHERE id = ?`,
              [finalStatus, errorCode, errorDescription, paymentId],
              (err) => {
                if (err) {
                  console.error('Error updating payment status:', err);
                }
              }
            );
          }, processingDelay);

          // Return initial response with processing status
          res.status(201).json({
            id: paymentId,
            order_id: order_id,
            amount: amount,
            method: method,
            status: 'processing',
            created_at: new Date().toISOString(),
          });
        }
      );
    }
  );
});

/**
 * GET /api/v1/payments/:payment_id
 * Retrieve payment details
 */
app.get('/api/v1/payments/:payment_id', authenticateAPI, (req, res) => {
  const { payment_id } = req.params;
  const merchantId = req.merchantId;

  db.get(
    'SELECT * FROM payments WHERE id = ? AND merchant_id = ?',
    [payment_id, merchantId],
    (err, row) => {
      if (err) {
        return res.status(500).json({
          code: 'INTERNAL_ERROR',
          description: 'Failed to retrieve payment',
        });
      }

      if (!row) {
        return res.status(404).json({
          code: 'PAYMENT_NOT_FOUND',
          description: 'Payment not found',
        });
      }

      res.json(row);
    }
  );
});

/**
 * GET /api/v1/payments
 * List all payments for authenticated merchant
 */
app.get('/api/v1/payments', authenticateAPI, (req, res) => {
  const merchantId = req.merchantId;

  db.all(
    'SELECT * FROM payments WHERE merchant_id = ? ORDER BY created_at DESC',
    [merchantId],
    (err, rows) => {
      if (err) {
        return res.status(500).json({
          code: 'INTERNAL_ERROR',
          description: 'Failed to retrieve payments',
        });
      }

      res.json({
        payments: rows || [],
        count: (rows || []).length,
      });
    }
  );
});

/**
 * GET /api/v1/merchant/stats
 * Get merchant statistics
 */
app.get('/api/v1/merchant/stats', authenticateAPI, (req, res) => {
  const merchantId = req.merchantId;

  db.all(
    `SELECT 
      COUNT(*) as total_transactions,
      SUM(amount) as total_amount,
      SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) as successful_payments,
      COUNT(*) as total_payments
    FROM payments 
    WHERE merchant_id = ?`,
    [merchantId],
    (err, rows) => {
      if (err) {
        return res.status(500).json({
          code: 'INTERNAL_ERROR',
          description: 'Failed to retrieve statistics',
        });
      }

      const stats = rows[0] || {};
      const totalPayments = stats.total_payments || 0;
      const successfulPayments = stats.successful_payments || 0;
      const successRate = totalPayments > 0 ? (successfulPayments / totalPayments) * 100 : 0;

      res.json({
        total_transactions: stats.total_transactions || 0,
        total_amount: stats.total_amount || 0,
        successful_payments: successfulPayments,
        total_payments: totalPayments,
        success_rate: parseFloat(successRate.toFixed(2)),
      });
    }
  );
});

/**
 * GET /api/v1/merchant/credentials
 * Get merchant API credentials (for demo purposes)
 */
app.get('/api/v1/merchant/credentials', authenticateAPI, (req, res) => {
  const merchantId = req.merchantId;

  db.get(
    'SELECT api_key, api_secret, name FROM merchants WHERE id = ?',
    [merchantId],
    (err, row) => {
      if (err || !row) {
        return res.status(500).json({
          code: 'INTERNAL_ERROR',
          description: 'Failed to retrieve credentials',
        });
      }

      res.json({
        api_key: row.api_key,
        api_secret: row.api_secret,
        name: row.name,
      });
    }
  );
});

// ============================================================================
// ERROR HANDLING
// ============================================================================

app.use((req, res) => {
  res.status(404).json({
    code: 'NOT_FOUND',
    description: 'Endpoint not found',
  });
});

app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({
    code: 'INTERNAL_ERROR',
    description: 'Internal server error',
  });
});

// ============================================================================
// SERVER START
// ============================================================================

app.listen(PORT, () => {
  console.log(`Payment Gateway API running on http://localhost:${PORT}`);
});
