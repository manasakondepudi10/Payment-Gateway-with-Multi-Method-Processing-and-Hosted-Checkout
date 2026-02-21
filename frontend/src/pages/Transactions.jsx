import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

export default function Transactions({ credentials }) {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchPayments();
    const interval = setInterval(fetchPayments, 5000);
    return () => clearInterval(interval);
  }, [credentials]);

  const fetchPayments = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/v1/payments`, {
        headers: {
          'X-Api-Key': credentials.apiKey,
          'X-Api-Secret': credentials.apiSecret,
        },
      });
      setPayments(response.data.payments || []);
      setError('');
    } catch (err) {
      setError('Failed to fetch transactions');
      console.error('Error fetching transactions:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <div className="pg-transactions">
      <h2>Transactions</h2>

      {error && <div className="pg-error-message">{error}</div>}

      {loading ? (
        <p>Loading transactions...</p>
      ) : payments.length === 0 ? (
        <p>No transactions found</p>
      ) : (
        <div className="pg-table-container">
          <table data-testid="transactions-table" className="pg-transactions-table">
            <thead>
              <tr>
                <th>Payment ID</th>
                <th>Order ID</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Status</th>
                <th>Created At</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment.id} data-testid="transaction-row">
                  <td data-testid="payment-id">{payment.id}</td>
                  <td data-testid="order-id">{payment.order_id}</td>
                  <td data-testid="amount">₹{payment.amount}</td>
                  <td data-testid="method">{payment.method.toUpperCase()}</td>
                  <td data-testid="status">
                    <span
                      className={`pg-status-badge pg-status-${payment.status.toLowerCase()}`}
                    >
                      {payment.status.toUpperCase()}
                    </span>
                  </td>
                  <td data-testid="created-at">{formatDate(payment.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
