# Payment Gateway - Multi-Method Processing with Hosted Checkout

A complete payment gateway platform supporting UPI and Card payments with merchant dashboard and hosted checkout page.

## Features

- **Multi-Method Payments**: UPI (VPA) and Card payment support
- **Merchant Dashboard**: Authentication, real-time statistics, transaction monitoring
- **Hosted Checkout**: Dynamic order management with secure payment processing
- **API Authentication**: X-Api-Key/Secret header validation on all endpoints
- **Payment Validation**: Luhn algorithm, VPA regex, card network detection, expiry validation
- **Real-time Updates**: 5-second polling for dashboard stats, 500ms for payment status
- **Docker Support**: Complete orchestration with health checks

## Tech Stack

- **Backend**: Node.js 18 + Express.js
- **Frontend**: React 18 with Axios
- **Database**: SQLite3 (auto-initialized)
- **Containerization**: Docker & Docker Compose

## Quick Start

### Prerequisites
- Docker & Docker Compose installed

### Launch

```bash
docker-compose up --build
```

Services start at:
- Dashboard: http://localhost:3000
- Checkout: http://localhost:3001
- API: http://localhost:8000

## Test Credentials

**Dashboard Login**:
- Email: merchant@test.com
- Password: test123

**API Headers**:
- X-Api-Key: pk_test_YqZvQa7cR3kM9pL2wXnJ
- X-Api-Secret: sk_test_5tG8hJ2kL9mN3pQ6rS0u

## API Endpoints

- `POST /api/v1/orders` - Create order
- `GET /api/v1/orders/:id` - Fetch order
- `POST /api/v1/payments` - Create payment (UPI/Card)
- `GET /api/v1/payments/:id` - Get payment status
- `GET /api/v1/merchant/stats` - Merchant statistics
- `GET /api/health` - Health check

## Payment Methods & Validation

**UPI**: Valid VPA format (user@bank) validated with regex
**Card**: Luhn validation, network detection (Visa/MC/Amex/Discover), future expiry (MM/YY)

## Project Structure

```
├── backend/              # Express API server
├── frontend/             # Merchant dashboard (React)
├── checkout-page/        # Hosted checkout UI (React)
├── docker-compose.yml    # Service orchestration
└── README.md             # This file
```

## Local Development Setup

```bash
# Backend
cd backend && npm install && npm start

# Dashboard (new terminal)
cd frontend && npm install && npm start

# Checkout Page (new terminal)
cd checkout-page && npm install && npm start
```

## Troubleshooting

- **Port conflict**: Change ports in docker-compose.yml
- **Database issues**: Delete data/database/payment_gateway.db and restart
- **Payment stuck**: Enable TEST_MODE=true in backend .env for instant processing
- **Auth failed**: Verify X-Api-Key/Secret headers in API requests
- **Services not starting**: Run `docker-compose logs api` for backend errors

## Test Card Numbers

- Visa: 4532123456789010
- Mastercard: 5425233010103442
- Amex: 374245455400126
- Discover: 6011111111111117

## Database Schema

Tables: merchants (api_key, api_secret), orders (merchant_id, amount, status), payments (order_id, method, status, card_last_four, vpa)

## Security

- Sensitive data in .env files (never commit)
- Only card last 4 digits stored, CVV never persisted
- Server-side validation on all inputs
- Use HTTPS in production
