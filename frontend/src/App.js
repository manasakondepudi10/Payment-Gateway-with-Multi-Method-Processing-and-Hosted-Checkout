import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Dashboard from './pages/Dashboard';
import Transactions from './pages/Transactions';
import Checkout from './pages/Checkout';
import Login from './pages/Login';
import './App.css';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentPage, setCurrentPage] = useState('home');
  const [credentials, setCredentials] = useState({
    apiKey: localStorage.getItem('apiKey') || '',
    apiSecret: localStorage.getItem('apiSecret') || '',
  });

  useEffect(() => {
    if (credentials.apiKey && credentials.apiSecret) {
      setIsLoggedIn(true);
    }
  }, []);

  const handleLogin = (apiKey, apiSecret) => {
    setCredentials({ apiKey, apiSecret });
    localStorage.setItem('apiKey', apiKey);
    localStorage.setItem('apiSecret', apiSecret);
    setIsLoggedIn(true);
    setCurrentPage('home');
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setCredentials({ apiKey: '', apiSecret: '' });
    localStorage.removeItem('apiKey');
    localStorage.removeItem('apiSecret');
    setCurrentPage('home');
  };

  if (!isLoggedIn) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="pg-dashboard-container">
      <nav className="pg-navbar">
        <h1>Payment Gateway Dashboard</h1>
        <div className="pg-nav-links">
          <button
            className={`pg-nav-btn ${currentPage === 'home' ? 'active' : ''}`}
            onClick={() => setCurrentPage('home')}
          >
            Home
          </button>
          <button
            className={`pg-nav-btn ${currentPage === 'transactions' ? 'active' : ''}`}
            onClick={() => setCurrentPage('transactions')}
          >
            Transactions
          </button>
          <button
            className={`pg-nav-btn ${currentPage === 'checkout' ? 'active' : ''}`}
            onClick={() => setCurrentPage('checkout')}
          >
            Checkout
          </button>
          <button className="pg-nav-btn logout" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </nav>

      <main className="pg-main-content">
        {currentPage === 'home' && <Dashboard credentials={credentials} />}
        {currentPage === 'transactions' && <Transactions credentials={credentials} />}
        {currentPage === 'checkout' && <Checkout credentials={credentials} />}
      </main>
    </div>
  );
}
