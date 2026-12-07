<div align="center">

# 📍 LocalLink
### **Discover. Connect. Get Things Done.**

**India's Full-Stack Hyperlocal Service Discovery & Booking Marketplace**

[![Live Demo](https://img.shields.io/badge/🌐_Live_Demo-Visit_App-2563EB?style=for-the-badge)](https://your-locallink-frontend-url.vercel.app)
[![API Docs](https://img.shields.io/badge/📘_API_Docs-Swagger_UI-172B4D?style=for-the-badge)](https://your-locallink-api-url.up.railway.app/api/v1/docs)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Express](https://img.shields.io/badge/Express-4.21-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white)](./docker-compose.yml)

[Explore Live Demo](https://your-locallink-frontend-url.vercel.app) • [API Swagger Docs](https://your-locallink-api-url.up.railway.app/api/v1/docs) • [Architecture](./docs/architecture.md) • [Deployment Guide](./docs/deployment.md)

</div>

---

## 🌐 Live Deployed Demo *(Update Links After Hosting)*

> **Note:** Replace the placeholder URLs below with your live Vercel / Netlify / Railway URLs after deploying.

| Service | URL | Status |
| :--- | :--- | :--- |
| **Frontend Marketplace** | [`https://your-locallink-frontend-url.vercel.app`](https://your-locallink-frontend-url.vercel.app) | 🔗 Replace with live URL |
| **Backend REST API** | [`https://your-locallink-api-url.up.railway.app/api/v1`](https://your-locallink-api-url.up.railway.app/api/v1) | 🔗 Replace with live URL |
| **Swagger OpenAPI Docs** | [`https://your-locallink-api-url.up.railway.app/api/v1/docs`](https://your-locallink-api-url.up.railway.app/api/v1/docs) | 🔗 Replace with live URL |

---

## 🚀 Why LocalLink?

LocalLink bridges the gap between **households & businesses across India** and **verified local service professionals** — eliminating guesswork with upfront INR pricing, conflict-free slot booking, real-time Socket.IO chat, and complete role-based dashboards.

<table>
  <tr>
    <td width="33%" valign="top">
      <h3>🛒 For Customers</h3>
      <ul>
        <li>Search across <strong>all Indian cities & 6-digit pincodes</strong></li>
        <li>Filter by category, rating, price & <strong>Verified</strong> badge</li>
        <li>Book time slots with <strong>locked INR price snapshots</strong></li>
        <li>Real-time <strong>Socket.IO chat</strong> & live booking timeline</li>
        <li>Save favourites & leave <strong>booking-verified reviews</strong></li>
      </ul>
    </td>
    <td width="33%" valign="top">
      <h3>🛠️ For Service Providers</h3>
      <ul>
        <li>Launch a professional storefront in minutes</li>
        <li>Manage services, service areas & 7-day availability</li>
        <li>Private document upload for <strong>Verified Badge</strong></li>
        <li>Accept, track & complete customer bookings</li>
        <li>Upgrade to <strong>Pro / Premium</strong> plans with coupons</li>
      </ul>
    </td>
    <td width="33%" valign="top">
      <h3>🛡️ For Administrators</h3>
      <ul>
        <li>Live database-backed KPIs & <strong>Recharts</strong> analytics</li>
        <li>Review private verification docs with <strong>audit trail</strong></li>
        <li>Configure subscription plans, coupons & featured slots</li>
        <li>Moderate reviews, resolve complaints & suspend accounts</li>
        <li>Track <strong>gross, refund & net INR revenue</strong></li>
      </ul>
    </td>
  </tr>
</table>

---

## 💎 Provider Growth Plans (Database-Configurable)

| Plan | Monthly | Yearly | Key Benefits |
| :--- | :---: | :---: | :--- |
| **Free** | **₹0** | ₹0 | Basic profile, up to 3 services, 2 service areas, booking management |
| **Pro** | **₹299** | ₹2,999 | Up to 15 services, 8 service areas, booking analytics, priority support |
| **Premium** | **₹599** | ₹5,999 | Up to 50 services, Featured Spotlight eligibility, **Premium Badge**, priority placement |

---

## ✨ Key Engineering Highlights

- **Zero Double-Booking:** Prisma `$transaction` conflict checks validate provider working hours and overlapping slots atomically.
- **Authoritative Pricing:** Booking creation ignores client prices and snapshots `service.priceInr` directly on the backend.
- **Security First:** Argon2id password hashing, HTTP-only JWT cookies with refresh token rotation, 5-attempt login lockout, Helmet, CORS, rate limiting, and private non-public storage for verification documents.
- **Payment Ready:** Razorpay Orders + HMAC-SHA256 signature & webhook verification, paired with an isolated local development simulator (automatically blocked in production).

---

<details>
<summary><b>🧰 Tech Stack & Architecture</b> (Click to expand)</summary>

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, React Hook Form, Zod, Lucide React, Recharts, Socket.IO Client |
| **Backend** | Node.js 22, Express, TypeScript, Prisma ORM, Zod, Argon2id, JWT, Socket.IO, Helmet, Express Rate Limit, Swagger UI |
| **Database** | MySQL 8 (Production / Docker via `schema.mysql.prisma`) & SQLite (Zero-config local dev via `schema.prisma`) |
| **QA & DevOps** | Vitest, React Testing Library, Supertest, Playwright E2E, ESLint, Prettier, Docker, Docker Compose, GitHub Actions CI |

</details>

<details>
<summary><b>📁 Monorepo Structure</b> (Click to expand)</summary>

```text
LocalLink/
├── apps/
│   ├── backend/          # Express API, Prisma schemas & seed, Socket.IO, adapters
│   └── frontend/         # React + Vite + Tailwind CSS SPA
├── packages/
│   └── shared/           # Shared Zod schemas, enums, Pan-India locations, state machine
├── docs/                 # Architecture, Deployment Guide, Postman Collection
├── e2e/                  # Playwright end-to-end journeys
├── docker-compose.yml    # MySQL 8 + Backend + Frontend containers
└── .env.example          # Environment configuration template
```

</details>

<details>
<summary><b>⚡ Quick Local Setup (Run in 2 Minutes)</b> (Click to expand)</summary>

```bash
# 1. Clone & copy environment config
git clone https://github.com/im-harshad/LocalLink.git
cd LocalLink
cp .env.example .env

# 2. Install dependencies & build shared package
npm install
npm run build:shared

# 3. Setup database & seed demo data
npm run prisma:generate
npx prisma db push --schema=apps/backend/prisma/schema.prisma
npm run prisma:seed

# 4. Start both Backend (4000) & Frontend (5173)
npm run dev
```

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:4000/api/v1`
- **Swagger UI:** `http://localhost:4000/api/v1/docs`

</details>

<details>
<summary><b>🐳 Docker Compose Setup (MySQL 8 + API + Web)</b> (Click to expand)</summary>

```bash
cp .env.example .env
docker compose up --build -d
docker compose exec backend npx prisma migrate deploy
docker compose exec backend npm run prisma:seed
```

- **Docker Frontend:** `http://localhost:8080`
- **Docker Health Check:** `http://localhost:4000/api/v1/health`

</details>

<details>
<summary><b>🧪 Testing & Quality Commands</b> (Click to expand)</summary>

```bash
npm run lint               # ESLint across all workspaces
npm run typecheck          # TypeScript strict checks
npm run test:backend       # Backend unit & Supertest integration tests
npm run test:frontend      # Frontend component tests
npm run test:e2e           # Playwright E2E journeys
npm run build              # Full production build verification
```

</details>

<details>
<summary><b>🔑 Development Demo Accounts (Dev Only)</b> (Click to expand)</summary>

Seeded only when `NODE_ENV !== 'production'` via `npm run prisma:seed`:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Customer** | `customer@locallink.demo` | `LocalLink@123` |
| **Provider** | `provider@locallink.demo` | `LocalLink@123` |
| **Admin** | `admin@locallink.demo` | `LocalLink@123` |

To provision a production Admin securely via CLI:
```bash
ADMIN_SEED_EMAIL=admin@yourdomain.in ADMIN_SEED_PASSWORD=StrongPassword123 npm run admin:create
```

</details>

---

## 📄 Documentation & Deployment

- **System Architecture:** [docs/architecture.md](./docs/architecture.md)
- **Production Deployment Guide:** [docs/deployment.md](./docs/deployment.md)
- **Postman Collection:** [docs/postman_collection.json](./docs/postman_collection.json)

---

<div align="center">

Built with ❤️ for local businesses and customers across India.

</div>
