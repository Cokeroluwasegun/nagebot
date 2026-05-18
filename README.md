# NAGEBOT (SME Ops AI - WhatsApp Assistant)

AI-powered WhatsApp assistant for Nigerian small businesses to manage customer orders and operations.

## Features

### For Customers:
- 🛍️ Product inquiries
- 💰 Price checks
- 📦 Place orders
- 📊 Track order status
- ❓ Get business information

### For Business Owners:
- 📦 Add/manage products
- 📋 View and manage orders
- ✅ Confirm/cancel orders
- 💳 Track payments
- 📊 View sales analytics

## Setup

### Prerequisites
- Node.js 18+
- PostgreSQL
- WhatsApp Business account

### Installation

1. Clone and install:
```bash
git clone <your-repo>
cd nagebot
npm install
```

2. Configure environment:
```bash
cp .env.example .env
# Edit .env with your business details
```

3. Setup database:
```bash
npm run db:setup
```

4. Start:
```bash
npm run dev
```

5. Scan QR code with business WhatsApp number

## Usage

### Customer Commands:
- "Do you have iPhone 13?"
- "How much is Samsung A54?"
- "I want to order iPhone 13 128GB"
- "What's my order status?"

### Owner Commands:
- "Add product: iPhone 13, ₦450000, 10"
- "Show pending orders"
- "Confirm ORD-001"
- "Mark ORD-001 as paid"
- "Show today's sales"

## Deployment

### Railway

```bash
railway init
railway add postgresql
railway variables set BUSINESS_NAME="Your Business"
railway variables set BUSINESS_OWNER_PHONE="+234..."
railway variables set GROQ_API_KEY="gsk_..."
git push railway main
railway run npm run db:setup
```

## Tech Stack

- Node.js + Express
- PostgreSQL
- Groq AI (Llama 3.1)
- WhatsApp Web.js

## License

ISC