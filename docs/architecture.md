# LocalLink Architecture Overview

## Monorepo Workspaces

1. `packages/shared` (`@locallink/shared`): Single source of truth for Zod validation schemas, role/status enums, Maharashtra location presets, default categories, and the booking status transition state machine.
2. `apps/backend` (`@locallink/backend`): Modular Express + TypeScript REST API (`/api/v1`), Socket.IO real-time server, Prisma ORM (MySQL 8), Argon2id password hashing, HTTP-only JWT cookie authentication with refresh token rotation, and pluggable adapters for Payment, Email, and Storage.
3. `apps/frontend` (`@locallink/frontend`): React 18 + Vite + Tailwind CSS application using CSS design tokens, TanStack Query for server state, and role-guarded dashboards for Customers, Providers, and Administrators.

## Critical Workflows

- **Double-Booking Prevention:** `POST /api/v1/bookings` and `PATCH /api/v1/bookings/:id/reschedule` execute inside a Prisma `$transaction`, verifying provider working hours and checking overlapping active bookings (`PENDING`, `ACCEPTED`, `CONFIRMED`, `IN_PROGRESS`) before writing.
- **Authoritative Pricing:** Booking creation ignores any client-submitted price and records `service.priceInr` into `Booking.priceSnapshotInr`.
- **Subscription Entitlements:** `getActiveProviderEntitlements()` automatically expires past-due subscriptions, falls back to Free plan limits without deleting provider data, and enforces `maxServices` and `maxServiceAreas` on the backend.
- **Private Verification Documents:** Verification uploads are saved to `PRIVATE_DOCS_DIR` (never served via `/uploads`) and streamed only through `GET /api/v1/admin/verifications/:id/documents/:docId` behind `ADMIN` RBAC.
