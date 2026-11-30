# MIKUCHARMS Store

Luxury jewelry storefront and admin dashboard built with the Next.js App Router.

## Current phase

The storefront renders catalog data from `src/lib/products.ts` and uses server-side Neon access through `src/lib/db.ts`. Authentication is handled by Neon Auth; the app does not use a Supabase client or service role.

## Stack

- Next.js App Router, TypeScript, Tailwind CSS v4
- Neon Postgres with TLS, pooled/unpooled connections, and a least-privilege `mk_app` database role
- Neon Auth (Managed Auth) through `src/app/api/auth/[...path]/route.ts`
- Zod + React Hook Form for validated mutations
- Cash on Delivery enabled; Stripe fields are reserved for Phase 3
- Transactional email skipped for now

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the environment template:

   ```bash
   cp .env.example .env.local
   ```

   Set values from your Neon dashboard and secret manager. Values are intentionally not documented here or in tracked files. Use the variable names listed below; keep server-only values off the client and never commit `.env.local`.

3. Link the repository to Neon if needed (`neon init`), then apply the tracked migrations:

   ```bash
   npm run db:neon:migrate
   ```

4. Seed sample catalog data:

   ```bash
   npm run db:neon:seed
   ```

   Seeding is a local/development step. It optionally promotes an existing Neon Auth user identified by `SEED_ADMIN_EMAIL`; it does not create accounts or passwords.

5. Start the app:

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000`. The homepage should look identical to the original `index.html`.

## Environment variables

Values are intentionally omitted. Only `NEXT_PUBLIC_SITE_URL` is browser-safe; all other names below are deployment/server configuration.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Pooled Neon Postgres connection used by app queries |
| `DATABASE_URL_UNPOOLED` | Unpooled Neon Postgres connection used by migrations and seeding |
| `NEON_AUTH_BASE_URL` | Neon Auth base URL |
| `NEON_AUTH_COOKIE_SECRET` | Server-only cookie signing secret |
| `NEON_AUTH_JWKS_URL` | JWKS URL used by Neon Auth token verification |
| `NEON_BRANCH` | Neon branch name |
| `NEON_BRANCH_ID` | Neon branch identifier |
| `NEON_FUNCTION_HOST_SUFFIX` | Neon Auth function host suffix |
| `NEXT_PUBLIC_SITE_URL` | Absolute site URL used by auth callbacks |
| `SEED_ADMIN_EMAIL` | Optional existing Neon Auth user to promote during local seeding |

## Project scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create a production build |
| `npm run typecheck` | Run TypeScript checks without emitting files |
| `npm run lint` | Run the secret scan and ESLint |
| `npm run test` | Run the test suite |
| `npm run db:neon:migrate` | Apply tracked SQL in `neon/migrations/` |
| `npm run db:neon:seed` | Seed local catalog data and optionally promote an admin |

See `SUPABASE_SETUP.md` (now the Neon setup guide) for `neon init` and `neon deploy` usage.

## Creating the first admin

Create the account through Neon Auth. If `SEED_ADMIN_EMAIL` is set during local seeding, the seed script promotes that existing Neon Auth profile to `admin`; it does not create an account or password. Passwords cannot be migrated from the former provider, so users must sign up or reset through Neon Auth. Do not place admin credentials in tracked files.

`/admin` checks the authenticated user and the `public.is_admin(...)` database function, then fails closed. Neon Managed Auth does not provide MFA in this setup, so the admin page currently displays no store data until MFA is reimplemented and enforced on the server.

## Verifying the Neon migration

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

Then confirm:

- `/` renders the unchanged homepage and reads catalog data from Neon.
- `/api/auth/*` handles Neon Auth sign-in and callback flows.
- `public.neon_migrations` records the applied files from `neon/migrations/`.
- `profiles`, `categories`, `products`, `product_variants`, `carts`, `cart_items`, `orders`, `order_items`, `coupons`, `coupon_redemptions`, `shipping_zones`, `shipping_rates`, `store_settings`, and `order_events` exist with RLS enabled.
- Non-admin users cannot access admin data; the admin page displays no store data.
- `place_order` rejects a quantity larger than available stock.

## Security

Public routes are statically rendered and protected by a static Content-Security-Policy configured in `next.config.mjs`. Account, checkout, admin, login, signup, and password-reset routes are matched by `src/middleware.ts`; they receive a nonce-based CSP and Neon Auth middleware.

The tradeoff is that the public CSP permits inline scripts and inline styles because the Next.js App Router emits inline bootstrap data and the current Tailwind setup uses inline style attributes. Sensitive routes keep the stricter nonce-based policy. Public pages render only escaped React output and config-backed catalog data; they must never render raw user-supplied HTML with `dangerouslySetInnerHTML` or equivalent.

Deferred hardening:

- Remove `'unsafe-inline'` from `script-src` on public pages by moving to nonce-aware public layouts or hash-based scripts.
- Remove `'unsafe-inline'` from `style-src` and `style-src-attr` once dynamic inline styles are eliminated.
- Replace the in-memory rate limiter with a shared store before multi-instance deployment.
- Add automated RLS tests for `mk_app` with and without a user session.
- Rotate any credentials that were previously exposed in repository files.
