import React, { useState } from 'react';
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

export default function Checkout({ credentials }) {
  const [amount, setAmount] = useState('50000');
  const [orderId, setOrderId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      if (!amount || parseInt(amount) < 100) {
        setError('Amount must be at least ₹100');
        setLoading(false);
        return;
      }

      const response = await axios.post(
        `${API_BASE_URL}/api/v1/orders`,
        { amount: parseInt(amount) },
        {
          headers: {
            'X-Api-Key': credentials.apiKey,
            'X-Api-Secret': credentials.apiSecret,
            'Content-Type': 'application/json',
          },
        }
      );

      const newOrderId = response.data.id;
      setOrderId(newOrderId);
      setSuccess(true);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create order');
      setOrderId('');
      setSuccess(false);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCheckout = () => {
    if (orderId) {
      window.open(`http://localhost:3001?order_id=${orderId}`, '_blank');
    }
  };

  const preloadedOrders = [
    { id: 'order_DM5kCn9ZpYxR2Qj1', amount: '25000' },
    { id: 'order_Lw8fB3mN7tG4vS5p', amount: '150000' },
    { id: 'order_9hJ2Kq5Rx8tL1vM3', amount: '5000' },
  ];

  return (
    <div className="pg-checkout-page">
      <h2>Checkout</h2>

      <div className="pg-checkout-container">
        {/* Create New Order */}
        <div className="pg-checkout-section">
          <h3>Create New Order</h3>
          <form onSubmit={handleCreateOrder} className="pg-checkout-form">
            <div className="pg-form-group">
              <label htmlFor="amount">Amount (₹):</label>
              <input
                type="number"
                id="amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                min="100"
                placeholder="Enter amount"
                disabled={loading}
              />
              <small>Minimum: ₹100</small>
            </div>

            <button type="submit" disabled={loading} className="pg-btn-primary">
              {loading ? 'Creating Order...' : 'Create Order'}
            </button>
          </form>

          {error && <div className="pg-error-message">{error}</div>}
          {success && orderId && (
            <div className="pg-success-section">
              <div className="pg-success-message">✓ Order created successfully!</div>
              <div className="pg-order-details">
                <p>
                  <strong>Order ID:</strong> {orderId}
                </p>
                <p>
                  <strong>Amount:</strong> ₹{amount}
                </p>
              </div>
              <button onClick={handleOpenCheckout} className="pg-btn-checkout">
                Open Checkout →
              </button>
            </div>
          )}
        </div>

        {/* Pre-loaded Sample Orders */}
        <div className="pg-checkout-section">
          <h3>Sample Orders</h3>
          <p className="pg-section-desc">Quick access to pre-loaded demo orders</p>
          <div className="pg-orders-grid">
            {preloadedOrders.map((order) => (
              <div key={order.id} className="pg-order-card">
                <div className="pg-order-info">
                  <p className="pg-order-id">{order.id}</p>
                  <p className="pg-order-amount">₹{order.amount}</p>
                </div>
                <button
                  onClick={() => window.open(`http://localhost:3001?order_id=${order.id}`, '_blank')}
                  className="pg-btn-small"
                >
                  Go to Checkout
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
