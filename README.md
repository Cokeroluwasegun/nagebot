# SME Ops AI - WhatsApp Business Assistant

AI-powered WhatsApp assistant + management dashboards
for Nigerian small and medium businesses.

## System Overview
sme-ops-ai/
├── Backend Bot + API    (port 3000 + 4000)
├── Client Dashboard     (port 3001)
└── Admin Dashboard      (port 3002)

## Features

### WhatsApp Bot
- AI-powered customer conversations (Groq Llama 3.3)
- Product/Service inquiries and ordering
- Order and project management
- Automated responses 24/7

### Client Dashboard
- Real-time business analytics
- Product/Service management
- Order/Project tracking
- Customer database
- Business settings

### Admin Dashboard
- Multi-client management
- System monitoring
- Billing and invoices
- Support ticket system
- Platform analytics

## Tech Stack
- Node.js + Express (Backend)
- PostgreSQL (Database)
- Groq AI - Llama 3.3-70b (AI)
- WhatsApp Web.js (WhatsApp)
- Next.js 14 + Tailwind CSS (Dashboards)
- Recharts (Analytics)

## Quick Start

### 1. Is
```bash
npm install
cd client-dashboard && npm install
cd admin-dashboard && npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Fill in your values
```

### 3. Setup database
```bash
npm run db:setup
```

### 4. Start everything
```bash
# All services together
npm run dev:all

# Or individually
npm run dev              # Bot + API
npm run dev:client       # Client Dashboard
npm run dev:admin        # Admin Dashboard
```

### 5. Access dashboards
- Client Dashboard: http://localhost:3001
- Admin Dashboard:  http://localhost:3002
- API Health Check: http://localhost:4000/health

## Deployment
See Railway deployment guide in /docs

## License
Private - All Rights Reserved
