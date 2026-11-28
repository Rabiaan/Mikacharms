# MIKUCHARMS Store

Luxury jewelry storefront and admin dashboard built on top of the existing static homepage.

## Current phase

Phase 1 security hardening and Step 1 homepage conversion. The homepage is composed from React components in `src/components/home/` and reads live product/category data through `src/lib/products.ts`.

## Stack

- Next.js App Router, TypeScript, Tailwind CSS v4
- Supabase Postgres, Auth, Storage, Row Level Security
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

   Fill in your Supabase project URL, publishable key, and service role key. The service role key is server-only and must never be prefixed with `NEXT_PUBLIC_`.

3. Apply the migrations in order. With the Supabase CLI linked to your project:

   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npm run db:push
   ```

   Alternatively paste these files into the Supabase SQL editor in order:

   - `supabase/migrations/20261126000000_core_schema.sql`
   - `supabase/migrations/20261126000100_rls.sql`
   - `supabase/migrations/20261126000200_functions.sql`
   - `supabase/migrations/20261127000000_phase0_security.sql`

4. Seed sample data:

   ```bash
   npm run seed
   ```

5. Start the app:

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000`. The homepage should look identical to the original `index.html`.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Yes | Absolute site URL used by auth callbacks and emails |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Browser-safe publishable key, governed by RLS |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional | Legacy alias used when no publishable key is set |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-only key for trusted mutations and guest carts |
| `SEED_ADMIN_EMAIL` | Yes | Email used by the seed script for the first admin |
| `SEED_ADMIN_PASSWORD` | Yes | Password used by the seed script for the first admin |
| `STRIPE_SECRET_KEY` | Phase 3 | Stripe server key |
| `STRIPE_WEBHOOK_SECRET` | Phase 3 | Stripe webhook signature secret |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Phase 3 | Stripe browser key |
| `RESEND_API_KEY` | Optional | Reserved for future order emails |

## Creating the first admin

`npm run seed` creates `SEED_ADMIN_EMAIL` in Supabase Auth and promotes its profile to `admin`. Sign in with that email and change the password immediately.

To promote an existing user manually, run:

```sql
update public.profiles
set role = 'admin'
where id = (
  select id from auth.users where email = 'you@example.com'
);
```

Do not promote users by setting `raw_user_meta_data.role` during signup; the `handle_new_user` trigger always creates `customer` profiles to prevent privilege escalation.

## Verifying Phase 1

```bash
npm run typecheck
npm run lint
npm run build
```

Then confirm:

- `/` renders the unchanged homepage.
- Supabase contains `profiles`, `categories`, `products`, `product_variants`, `carts`, `cart_items`, `orders`, `order_items`, `coupons`, `coupon_redemptions`, `shipping_zones`, `shipping_rates`, `store_settings`, and `order_events`.
- The seeded admin profile has `role = 'admin'`.
- Anonymous queries return only active products and categories.
- `place_order` rejects a quantity larger than available stock.

## Security

Public routes are statically rendered and protected by a static Content-Security-Policy configured in `next.config.mjs`. `/account`, `/checkout`, `/admin`, `/login`, and `/signup` are the only routes matched by `src/middleware.ts`; they receive a nonce-based CSP and Supabase session refresh. If Supabase public environment variables are missing, middleware skips the refresh and logs one warning per server start.

The tradeoff is that the public CSP permits inline scripts and inline styles because the Next.js App Router emits inline bootstrap data and the current Tailwind setup uses inline style attributes. Sensitive routes keep the stricter nonce-based policy. Public pages render only escaped React output and config-backed catalog data; they must never render raw user-supplied HTML with `dangerouslySetInnerHTML` or equivalent.

Deferred hardening:

- Remove `'unsafe-inline'` from `script-src` on public pages by moving to nonce-aware public layouts or hash-based scripts.
- Remove `'unsafe-inline'` from `style-src` and `style-src-attr` once dynamic inline styles are eliminated.
- Replace the in-memory rate limiter with a shared store before multi-instance deployment.
- Finish RLS policy tests with anon and normal-user tokens.
- Rotate any credentials that were previously exposed in repository files.
