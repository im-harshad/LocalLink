# LocalLink Production Deployment Guide

## 1. Required External Services & Credentials

1. **Managed MySQL 8 Database:** Provision a MySQL 8 instance (e.g., Railway MySQL, PlanetScale, AWS RDS) and set `DATABASE_URL`.
2. **Backend Hosting (Docker-compatible):** Deploy `apps/backend/Dockerfile` (e.g., Railway, Render, Fly.io).
3. **Frontend Hosting:** Deploy `apps/frontend` (Vite static build `dist/`) on Vercel, Netlify, or Nginx (`apps/frontend/Dockerfile`). Set `VITE_API_BASE_URL` and `VITE_SOCKET_URL`.
4. **Payment Gateway (Razorpay):** Set `PAYMENT_PROVIDER=razorpay`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`. Configure Razorpay webhook URL to `https://<api-domain>/api/v1/subscriptions/webhook`.
5. **Email Transport (SMTP):** Set `EMAIL_PROVIDER=smtp`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM` with a verified domain.

## 2. Database Migration & Admin Provisioning

Never run `prisma/seed.ts` in production. Instead:

```bash
# 1. Apply migrations
npx prisma migrate deploy --schema=apps/backend/prisma/schema.prisma

# 2. Provision initial Admin account via CLI
ADMIN_SEED_EMAIL=admin@yourdomain.in \
ADMIN_SEED_PASSWORD=YourStrongAdminPassword123 \
ADMIN_SEED_NAME="Platform Administrator" \
npm run admin:create
```

## 3. Verification Checklist After Deploy

- `GET https://<api-domain>/api/v1/health` returns `200` with `status: "healthy"`.
- `GET https://<api-domain>/api/v1/docs` loads Swagger API documentation.
- Frontend loads without console errors and `CORS_ORIGINS` matches the production frontend origin.
