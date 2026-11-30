# TransportOS

Transport management SaaS starter for One Vision Technology with a React frontend and a Node.js/Express API.

## Stack
- Frontend: Vite, React, TypeScript, React Router, Lucide React
- Backend: Node.js, Express, TypeScript, Prisma
- Database: SQLite (local default via Prisma)

## Included
- Auth with JWT (`/api/auth/login`, `/api/auth/me`)
- Tenant-scoped module CRUD for trips, bookings, quotations, customers, transporters, fleet, loading, LR/bilty, hiring, memo, POD, invoices, payments, expenses, ledgers, tracking, reports, branches, users
- Live dashboard stats from the API
- React app that loads and saves data through the backend (no localStorage seed data)

## Requirements
- Node.js 20+
- npm 10+

## Setup
```bash
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

Frontend: http://localhost:5173  
API health: http://localhost:4000/api/health

## Demo login
- Email: `demo@onevision.in`
- Password: `Demo@123`

## Notes
- Copy `apps/api/.env.example` to `apps/api/.env` if needed. The starter ships with SQLite (`DATABASE_URL="file:./dev.db"`).
- Vite proxies `/api` to `http://localhost:4000` during local development.
- API routes always scope data by the authenticated user's `companyId`.
- Bank payouts, live GPS providers, GST filing, and messaging integrations are intentionally not executed until real credentials are configured.
