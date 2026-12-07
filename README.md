# LocalLink — Hyperlocal Service Discovery & Booking Marketplace

**Tagline:** *Discover. Connect. Get Things Done.*

LocalLink is a production-oriented, full-stack hyperlocal services marketplace built for India — starting with Maharashtra (Dombivli, Kalyan, Thane, Navi Mumbai, and surrounding areas).

---

## 1. Product Overview

LocalLink connects customers with local service professionals through a location-aware discovery, booking, messaging, and review platform, backed by role-based access control, provider document verification, configurable subscription plans, and an administration & revenue console.

## 2. Features

- **Public Marketplace:** Location-aware search (city, locality, pincode), category browsing (16 configurable categories), verified provider profiles, and responsive design (320px–1920px).
- **Customer Panel:** Service discovery, multi-address management, conflict-free booking requests with authoritative backend INR price snapshots, status tracking, booking rescheduling/cancellation, real-time Socket.IO chat, notifications, saved favourites, and booking-tied reviews.
- **Service Provider Panel:** Business storefront, service catalog management, service area & weekly availability scheduling, private verification document submission, booking request workflows, customer reviews, and subscription plan upgrades with coupon support.
- **Admin Panel:** Live database-backed KPIs and Recharts analytics, provider verification approval/rejection with audit trail, subscription plan configuration, complaint resolution, review moderation, account suspension/restoration, promotional coupons, featured/sponsored listings, and gross/refund/net revenue reporting.

## 3. Technology Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, React Hook Form, Zod, Lucide React, Recharts, Socket.IO Client
- **Backend:** Node.js 22, Express, TypeScript, Prisma ORM, Zod, Argon2id, JWT (HTTP-only cookies + refresh token rotation), Socket.IO, Helmet, Express Rate Limit, Swagger UI
- **Database:** MySQL 8
- **Infrastructure & QA:** Docker, Docker Compose, GitHub Actions CI, Vitest, React Testing Library, Supertest, Playwright

## 4. Architecture

See [docs/architecture.md](docs/architecture.md) for full details on monorepo boundaries, RBAC, booking transaction locks, and payment verification.

## 5. Project Structure

```text
LocalLink/
├── apps/
│   ├── backend/          # Express API, Prisma schema & seed, Socket.IO, adapters
│   └── frontend/         # React + Vite + Tailwind CSS SPA
├── packages/
│   └── shared/           # Shared Zod schemas, constants, state machines, types
├── docs/                 # Architecture, deployment, Postman collection
├── e2e/                  # Playwright end-to-end tests
├── docker-compose.yml    # Local MySQL 8 + Backend + Frontend stack
└── .env.example          # Environment variable template
```

## 6. Local Setup

```bash
cp .env.example .env
npm install
npm run build:shared
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:4000/api/v1`
- Swagger UI Docs: `http://localhost:4000/api/v1/docs`

## 7. Environment Variables

See `.env.example` for all required variables (`DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `RAZORPAY_*`, `SMTP_*`, `STORAGE_PROVIDER`, etc.). Never commit `.env` or secrets.

## 8. Database Setup

```bash
npm run prisma:migrate     # Apply Prisma schema migrations
npm run prisma:seed        # Seed categories, plans (FREE/PRO/PREMIUM), & dev demo data
```

To provision a production or custom Admin account securely via CLI:

```bash
ADMIN_SEED_EMAIL=admin@yourdomain.in ADMIN_SEED_PASSWORD=StrongPassword123 npm run admin:create
```

## 9. Docker Usage

```bash
cp .env.example .env
docker compose up --build -d
docker compose exec backend npx prisma migrate deploy
docker compose exec backend npm run prisma:seed
```

- Dockerized Frontend: `http://localhost:8080`
- Dockerized Backend Health: `http://localhost:4000/api/v1/health`

## 10. Testing

```bash
npm run lint               # ESLint across monorepo
npm run typecheck          # TypeScript strict check across all workspaces
npm run test:backend       # Backend unit & Supertest integration tests
npm run test:frontend      # Frontend component tests
npm run test:e2e           # Playwright E2E journeys (requires running app + seeded DB)
```

## 11. API Documentation

- Interactive OpenAPI / Swagger UI: `GET /api/v1/docs`
- OpenAPI JSON spec: `GET /api/v1/openapi.json`
- Postman Collection: [docs/postman_collection.json](docs/postman_collection.json)

## 12. Deployment

See [docs/deployment.md](docs/deployment.md) for production hosting instructions (Frontend, Backend Docker, Managed MySQL 8, S3/Cloudinary, Razorpay, and SMTP).

## 13. Demo Accounts (Development Only)

Seeded only when `NODE_ENV !== 'production'` via `npm run prisma:seed`:

| Role | Email | Password |
| :--- | :--- | :--- |
| Customer | `customer@locallink.demo` | `LocalLink@123` |
| Provider | `provider@locallink.demo` | `LocalLink@123` |
| Admin | `admin@locallink.demo` | `LocalLink@123` |

## 14. Known Limitations

- Paid subscription checkout uses an isolated local `simulator` adapter in development when Razorpay keys are absent; paid checkout is blocked in production until live Razorpay credentials are configured.
- Location discovery uses structured Maharashtra city, locality, and pincode matching rather than external paid map/GPS APIs.
- Local disk storage is used by default in development; S3/Cloudinary credentials should be configured for multi-instance production deployments.

## 15. Future Roadmap

- Live Razorpay recurring mandates & GST invoice PDF generation
- Map-based radius visualization with Google Maps / Mapbox
- Automated SMS/WhatsApp booking reminders
- Multi-language support (Marathi & Hindi)
