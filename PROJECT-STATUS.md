# MIKUCHARMS - Store Project Status

## Current Status: Neon Migration

The application is a Next.js storefront using Neon Postgres for data and Neon Auth for hosted authentication. Supabase is no longer the active backend.

## Current Stack

- **Frontend**: Next.js App Router, React, Tailwind CSS
- **Database**: Neon Postgres with RLS enforced through the `mk_app` database role and `app.user_id` session setting
- **Auth**: Neon Managed Auth via `@neon/auth` and the `/api/auth/[...path]` route handler
- **Catalog**: Static catalog in `src/lib/products.ts`, seeded into Neon by `npm run db:neon:seed`
- **Checkout**: Server action recomputes prices, shipping, discounts, and stock in SQL via `public.place_order`

## Completed Work

- Neon project and branch linked with the Neon CLI.
- Core schema, security functions, app role, and role guard migrations applied from `neon/migrations/`.
- Signup, signin, password reset, account pages, admin role check, navbar session, middleware, CSP, and image hosts migrated to Neon.
- Checkout and order lookup migrated to server-computed SQL functions.
- Supabase clients, env vars, package dependencies, and migration directory removed.

## Verification

- `npm run typecheck`
- `npm run lint`
- `npm run build`
- `npm audit --audit-level=high`
- `npm run db:neon:migrate`
- `npm run db:neon:seed`
- Production smoke test on port 3100, with the server stopped afterward.

## Remaining Work

- Admin dashboard remains fail-closed until Neon Managed Auth MFA is available or an approved MFA provider is integrated.
- Shared-store rate limiting is still process-local; use Redis/Upstash/Cloudflare before high-traffic launch.
- Add automated access-control, checkout price-tamper, IDOR, and replay tests.
