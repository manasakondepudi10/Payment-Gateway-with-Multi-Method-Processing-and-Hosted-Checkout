import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';
const API_KEY = process.env.REACT_APP_API_KEY || 'pk_test_YqZvQa7cR3kM9pL2wXnJ';
const API_SECRET = process.env.REACT_APP_API_SECRET || 'sk_test_5tG8hJ2kL9mN3pQ6rS0u';

export default function App() {
  const [orderId, setOrderId] = useState('order_GRTU9qkdaQPHpoHN');
  const [orderAmount, setOrderAmount] = useState(50000);
  const [view, setView] = useState('selection');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [paymentId, setPaymentId] = useState('');

  // UPI Form State
  const [vpa, setVpa] = useState('');

  // Card Form State
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [cardholderName, setCardholderName] = useState('');

  // Fetch order from URL parameter on mount
  useEffect(() => {
    const queryParams = new URLSearchParams(window.location.search);
    const urlOrderId = queryParams.get('order_id');
    if (urlOrderId) {
      setOrderId(urlOrderId);
      fetchOrderDetails(urlOrderId);
    }
  }, []);

  const fetchOrderDetails = async (oId) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/v1/orders/${oId}`, {
        headers: {
          'X-Api-Key': API_KEY,
          'X-Api-Secret': API_SECRET,
        },
      });
      setOrderAmount(response.data.amount);
    } catch (err) {
      console.error('Error fetching order:', err);
      // Use default amount if fetch fails
    }
  };

  const handleUpiPay = async () => {
    if (!vpa.trim()) {
      setErrorMessage('Please enter a valid VPA');
      return;
    }

    setLoading(true);
    setErrorMessage('');

    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/v1/payments`,
        {
          order_id: orderId,
          method: 'upi',
          vpa: vpa,
        },
        {
          headers: {
            'X-Api-Key': API_KEY,
            'X-Api-Secret': API_SECRET,
          },
        }
      );

      setPaymentId(response.data.id);
      setView('processing');

      // Poll for payment status
      pollPaymentStatus(response.data.id);
    } catch (err) {
      const errorDesc = err.response?.data?.description || 'Payment failed. Please try again.';
      setErrorMessage(errorDesc);
      setView('error');
    } finally {
      setLoading(false);
    }
  };

  const handleCardPay = async () => {
    // Validate card inputs
    if (!cardNumber.trim() || !expiry.trim() || !cvv.trim() || !cardholderName.trim()) {
      setErrorMessage('Please fill in all card details');
      return;
    }

    setLoading(true);
    setErrorMessage('');

    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/v1/payments`,
        {
          order_id: orderId,
          method: 'card',
          card_number: cardNumber,
          expiry: expiry,
          cardholder_name: cardholderName,
        },
        {
          headers: {
            'X-Api-Key': API_KEY,
            'X-Api-Secret': API_SECRET,
          },
        }
      );

      setPaymentId(response.data.id);
      setView('processing');

      // Poll for payment status
      pollPaymentStatus(response.data.id);
    } catch (err) {
      const errorDesc = err.response?.data?.description || 'Payment failed. Please try again.';
      setErrorMessage(errorDesc);
      setView('error');
    } finally {
      setLoading(false);
    }
  };

  const pollPaymentStatus = async (pId) => {
    const maxAttempts = 60; // 60 seconds max
    let attempts = 0;

    const poll = async () => {
      attempts++;
      try {
        const response = await axios.get(`${API_BASE_URL}/api/v1/payments/${pId}`, {
          headers: {
            'X-Api-Key': API_KEY,
            'X-Api-Secret': API_SECRET,
          },
        });

        if (response.data.status === 'processing') {
          if (attempts < maxAttempts) {
            setTimeout(poll, 500);
          } else {
            setErrorMessage('Payment processing timeout');
            setView('error');
          }
        } else if (response.data.status === 'success') {
          setSuccessMessage('Payment completed successfully!');
          setView('success');
        } else if (response.data.status === 'failed') {
          setErrorMessage(
            response.data.error_description || 'Payment failed. Please try again.'
          );
          setView('error');
        }
      } catch (err) {
        console.error('Error polling payment status:', err);
        if (attempts < maxAttempts) {
          setTimeout(poll, 500);
        }
      }
    };

    poll();
  };

  const handleRetry = () => {
    setView('selection');
    setVpa('');
    setCardNumber('');
    setExpiry('');
    setCvv('');
    setCardholderName('');
    setErrorMessage('');
    setSuccessMessage('');
    setPaymentId('');
  };

  const formatCurrency = (amount) => {
    return '₹' + (amount / 100).toFixed(2);
  };

  return (
    <div className="pg-checkout-container">
      <div className="pg-checkout-card">
        <h1>Payment Checkout</h1>

        {view !== 'selection' && (
          <div className="pg-order-summary">
            <h3>Order Details</h3>
            <div className="pg-order-row">
              <span>Order ID:</span>
              <strong data-testid="order-id">{orderId}</strong>
            </div>
            <div className="pg-order-row">
              <span>Amount:</span>
              <strong data-testid="order-amount">{formatCurrency(orderAmount)}</strong>
            </div>
          </div>
        )}

        {/* Payment Method Selection View */}
        {view === 'selection' && (
          <div className="pg-selection-view">
            <div className="pg-order-summary">
              <h3>Order Details</h3>
              <div className="pg-order-row">
                <span>Order ID:</span>
                <strong data-testid="order-id">{orderId}</strong>
              </div>
              <div className="pg-order-row">
                <span>Amount:</span>
                <strong data-testid="order-amount">{formatCurrency(orderAmount)}</strong>
              </div>
            </div>

            <h3>Select Payment Method</h3>
            <div className="pg-method-buttons">
              <button
                className="pg-method-btn"
                data-testid="method-upi"
                onClick={() => setView('upi')}
              >
                Pay with UPI
              </button>
              <button
                className="pg-method-btn"
                data-testid="method-card"
                onClick={() => setView('card')}
              >
                Pay with Card
              </button>
            </div>
          </div>
        )}

        {/* UPI Payment View */}
        {view === 'upi' && (
          <form
            className="pg-payment-form"
            data-testid="upi-form"
            onSubmit={(e) => {
              e.preventDefault();
              handleUpiPay();
            }}
          >
            <div className="pg-form-group">
              <label htmlFor="vpa">UPI ID (VPA):</label>
              <input
                id="vpa"
                type="text"
                data-testid="vpa-input"
                placeholder="username@bankname"
                value={vpa}
                onChange={(e) => setVpa(e.target.value)}
                required
              />
            </div>

            {errorMessage && <div className="pg-error-message">{errorMessage}</div>}

            <button
              type="submit"
              data-testid="pay-button"
              disabled={loading}
              className="pg-pay-button"
            >
              {loading ? 'Processing...' : 'Pay Now'}
            </button>

            <button
              type="button"
              className="pg-back-button"
              onClick={() => {
                setView('selection');
                setVpa('');
                setErrorMessage('');
              }}
            >
              Back to Selection
            </button>
          </form>
        )}

        {/* Card Payment View */}
        {view === 'card' && (
          <form
            className="pg-payment-form"
            data-testid="card-form"
            onSubmit={(e) => {
              e.preventDefault();
              handleCardPay();
            }}
          >
            <div className="pg-form-group">
              <label htmlFor="cardholderName">Cardholder Name:</label>
              <input
                id="cardholderName"
                type="text"
                data-testid="cardholder-name-input"
                placeholder="John Doe"
                value={cardholderName}
                onChange={(e) => setCardholderName(e.target.value)}
                required
              />
            </div>

            <div className="pg-form-group">
              <label htmlFor="cardNumber">Card Number:</label>
              <input
                id="cardNumber"
                type="text"
                data-testid="card-number-input"
                placeholder="4532 1234 5678 9010"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value.replace(/\s/g, ''))}
                required
              />
            </div>

            <div className="pg-form-row">
              <div className="pg-form-group">
                <label htmlFor="expiry">Expiry (MM/YY):</label>
                <input
                  id="expiry"
                  type="text"
                  data-testid="expiry-input"
                  placeholder="12/25"
                  value={expiry}
                  onChange={(e) => setExpiry(e.target.value)}
                  required
                />
              </div>

              <div className="pg-form-group">
                <label htmlFor="cvv">CVV:</label>
                <input
                  id="cvv"
                  type="text"
                  data-testid="cvv-input"
                  placeholder="123"
                  value={cvv}
                  onChange={(e) => setCvv(e.target.value)}
                  required
                  maxLength="4"
                />
              </div>
            </div>

            {errorMessage && <div className="pg-error-message">{errorMessage}</div>}

            <button
              type="submit"
              data-testid="pay-button"
              disabled={loading}
              className="pg-pay-button"
            >
              {loading ? 'Processing...' : 'Pay Now'}
            </button>

            <button
              type="button"
              className="pg-back-button"
              onClick={() => {
                setView('selection');
                setCardNumber('');
                setExpiry('');
                setCvv('');
                setCardholderName('');
                setErrorMessage('');
              }}
            >
              Back to Selection
            </button>
          </form>
        )}

        {/* Processing State */}
        {view === 'processing' && (
          <div data-testid="processing-state" className="pg-state-container pg-processing">
            <div className="pg-spinner"></div>
            <h2>Processing Payment</h2>
            <p>Your payment is being processed. Please wait...</p>
          </div>
        )}

        {/* Success State */}
        {view === 'success' && (
          <div data-testid="success-state" className="pg-state-container pg-success">
            <div className="pg-success-icon">✓</div>
            <h2>Payment Successful!</h2>
            <p>{successMessage}</p>
            <div className="pg-payment-details">
              <p>
                <strong>Payment ID:</strong> {paymentId}
              </p>
            </div>
            <button onClick={handleRetry} className="pg-action-button">
              Make Another Payment
            </button>
          </div>
        )}

        {/* Error State */}
        {view === 'error' && (
          <div data-testid="error-state" className="pg-state-container pg-error">
            <div className="pg-error-icon">✕</div>
            <h2>Payment Failed</h2>
            <p data-testid="error-message">{errorMessage}</p>
            <div className="pg-error-actions">
              <button
                data-testid="retry-button"
                onClick={handleRetry}
                className="pg-action-button"
              >
                Try Again
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
