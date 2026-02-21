import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

export default function Dashboard({ credentials }) {
  const [stats, setStats] = useState({
    total_transactions: 0,
    total_amount: 0,
    successful_payments: 0,
    success_rate: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, [credentials]);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/v1/merchant/stats`, {
        headers: {
          'X-Api-Key': credentials.apiKey,
          'X-Api-Secret': credentials.apiSecret,
        },
      });
      setStats(response.data);
      setError('');
    } catch (err) {
      setError('Failed to fetch statistics');
      console.error('Error fetching stats:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pg-dashboard">
      <h2>Dashboard</h2>

      {error && <div className="pg-error-message">{error}</div>}

      <div className="pg-credentials-section">
        <h3>API Credentials</h3>
        <div className="pg-credential-row">
          <label>API Key:</label>
          <div className="pg-credential-display" data-testid="api-key">
            {credentials.apiKey}
          </div>
        </div>
        <div className="pg-credential-row">
          <label>API Secret:</label>
          <div className="pg-credential-display" data-testid="api-secret">
            {credentials.apiSecret}
          </div>
        </div>
      </div>

      <div className="pg-stats-section">
        <h3>Statistics</h3>
        {loading ? (
          <p>Loading...</p>
        ) : (
          <div className="pg-stats-grid">
            <div className="pg-stat-card">
              <label>Total Transactions</label>
              <div className="pg-stat-value" data-testid="total-transactions">
                {stats.total_transactions}
              </div>
            </div>
            <div className="pg-stat-card">
              <label>Total Amount</label>
              <div className="pg-stat-value" data-testid="total-amount">
                ₹{stats.total_amount}
              </div>
            </div>
            <div className="pg-stat-card">
              <label>Successful Payments</label>
              <div className="pg-stat-value">
                {stats.successful_payments} / {stats.total_payments || 0}
              </div>
            </div>
            <div className="pg-stat-card">
              <label>Success Rate</label>
              <div className="pg-stat-value" data-testid="success-rate">
                {stats.success_rate}%
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
