import React, { useState } from 'react';

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // For demo purposes, we'll use hardcoded test credentials
      // In production, this would validate against a proper auth system
      const testEmail = 'merchant@test.com';
      const testPassword = 'test123';
      const testApiKey = 'pk_test_YqZvQa7cR3kM9pL2wXnJ';
      const testApiSecret = 'sk_test_5tG8hJ2kL9mN3pQ6rS0u';

      if (email === testEmail && password === testPassword) {
        onLogin(testApiKey, testApiSecret);
      } else {
        setError('Invalid email or password. Use test@example.com / test123');
      }
    } catch (err) {
      setError('Login failed: ' + (err.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pg-login-container">
      <div className="pg-login-box">
        <h1>Payment Gateway Login</h1>
        <form data-testid="login-form" onSubmit={handleSubmit}>
          {error && <div className="pg-error-message">{error}</div>}

          <div className="pg-form-group">
            <label htmlFor="email">Email:</label>
            <input
              id="email"
              type="email"
              data-testid="email-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
            />
          </div>

          <div className="pg-form-group">
            <label htmlFor="password">Password:</label>
            <input
              id="password"
              type="password"
              data-testid="password-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
          </div>

          <button
            type="submit"
            data-testid="login-button"
            disabled={loading}
            className="pg-login-button"
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <div className="pg-login-info">
          <p><strong>Demo Credentials:</strong></p>
          <p>Email: merchant@test.com</p>
          <p>Password: test123</p>
        </div>
      </div>
    </div>
  );
}
