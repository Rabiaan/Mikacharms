# DATABASE_CONTEXT — Mikucharms

Persistent database context for future work on the Neon implementation. Read this before changing Neon schema, auth, checkout, RLS, or deployment configuration.

Last updated: 2026-11-30. This describes the repository state; it is not a live verification of the remote branch.

## 1. Neon target

- Project linkage and branch selection are intentionally not recorded in tracked docs.
- Use the Neon CLI context or dashboard to select the intended project and branch.
- Database names are environment-specific and must be read from the Neon dashboard or CLI.

Project identifiers, branch identifiers, connection values, auth URLs, and secrets live only in the Neon dashboard, the local environment, and the deployment secret store. No values are reproduced in this file.

## 2. Environment variable names

Values are intentionally omitted. These are the only environment variable names to use for this backend:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Pooled connection used by app queries |
| `DATABASE_URL_UNPOOLED` | Unpooled connection used by migrations and seeding |
| `NEON_AUTH_BASE_URL` | Neon Auth base URL |
| `NEON_AUTH_COOKIE_SECRET` | Server-only cookie signing secret |
| `NEON_AUTH_JWKS_URL` | JWKS URL used for token verification |
| `NEON_BRANCH` | Neon branch name |
| `NEON_BRANCH_ID` | Neon branch identifier |
| `NEON_FUNCTION_HOST_SUFFIX` | Neon Auth function host suffix |
| `NEXT_PUBLIC_SITE_URL` | Absolute site URL used by auth callbacks |
| `SEED_ADMIN_EMAIL` | Optional existing Neon Auth user to promote during local seeding |

Only `NEXT_PUBLIC_SITE_URL` is browser-safe. All other names are server or deployment configuration; never print or commit their values.

## 3. CLI and commands

From the repository root, use `neon init` to link the repo to the Neon project and `neon deploy` for CLI-managed branch/schema changes. The checked-in SQL is applied with the project scripts:

```bash
npm run db:neon:migrate
npm run db:neon:seed
```

`npm run db:neon:migrate` reads sorted `.sql` files from `neon/migrations/`, records filenames in `public.neon_migrations`, and skips files already recorded. The current runner records `0001_core.sql` without executing it, so a newly provisioned branch must already have the core schema before the later migrations are run.

`npm run db:neon:seed` loads catalog data from `src/lib/products.ts`, creates categories, products, shipping, settings, and coupons, and optionally promotes an existing Neon Auth user whose email matches `SEED_ADMIN_EMAIL`. It does not create accounts or passwords.

## 4. Migration files

- `neon/migrations/0001_core.sql` — extensions, enums, 14 application tables, indexes, timestamps, RLS enablement, and baseline policies.
- `neon/migrations/0002_functions.sql` — validation helpers, checkout/lookup functions, role guard, and pinned `search_path` settings.
- `neon/migrations/0003_app_role.sql` — `mk_app` role, grants, function execute permissions, and the PKR currency constraint.

Do not add Supabase-era migration files back to the active path. Historical SQL outside `neon/migrations/` is not applied by the current runner.

## 5. Runtime database access

`src/lib/db.ts` uses a server-only connection pool with TLS verification. Each query begins a transaction, sets the local role to `mk_app`, sets the current user context, and clears privileged access before running SQL.

RLS is enabled on all 14 application tables. Policies use `current_setting('app.user_id', true)` for ownership and `app.privileged` for privileged operations. Direct browser access to the database does not exist; all database work goes through server code.

## 6. Schema summary

Enums:

- `public.user_role`: `admin`, `customer`
- `public.order_status`: `pending`, `confirmed`, `processing`, `shipped`, `delivered`, `cancelled`, `refunded`
- `public.payment_status`: `pending`, `paid`, `failed`, `refunded`
- `public.payment_method`: `cod` only
- `public.coupon_type`: `percent`, `fixed`

Tables:

- `public.profiles` — keyed to `neon_auth.user`; role defaults to `customer`.
- `public.categories`, `public.products`, `public.product_variants` — catalog with active flags, stock constraints, and unique slugs/SKUs.
- `public.carts`, `public.cart_items` — owner-scoped carts; quantities are constrained from 1 to 100.
- `public.orders`, `public.order_items` — order records, purchase-time item snapshots, idempotency key, and hashed lookup token with expiry.
- `public.coupons`, `public.coupon_redemptions` — active/expiry/limit checks and one redemption per order.
- `public.shipping_zones`, `public.shipping_rates` — region matching and server-computed shipping.
- `public.store_settings` — singleton row; currency is PKR.
- `public.order_events` — order/payment status history.

Checkout behavior:

- Prices, discounts, shipping, totals, stock checks, and order status are server-side only.
- `place_order` requires an idempotency key, locks product/coupon rows, checks active status and stock, and decrements stock conditionally.
- Coupon redemption is counted in the same transaction.
- Lookup tokens are high-entropy, hashed at rest, returned once, and expire after 30 days.
- Order numbers are readable identifiers, not access credentials.

## 7. Auth and admin

Authentication is Neon Auth through `src/app/api/auth/[...path]/route.ts` and `src/lib/auth/`. Middleware protects account, checkout, admin, login, signup, and password-reset routes.

The admin page requires a signed-in user and `public.is_admin(...)`, then fails closed. Neon Managed Auth does not provide MFA in this setup, so no store data is displayed until MFA is reimplemented and enforced on the server. Existing passwords cannot be migrated from the former provider; users must create or reset accounts through Neon Auth.

## 8. Caveats before future changes

- Never accept a user ID, role, price, total, discount, stock value, or order status from the client.
- Keep `app.user_id` derived from the authenticated session; never pass a caller-supplied identity as trusted context.
- The profile role guard trigger currently fires on `UPDATE` of `role`; verify insert paths before allowing client-controlled profile creation with a role.
- Public token lookup has no DB rate limit; rate-limit it at the HTTP layer.
- Concurrent identical idempotency keys can still hit a unique-index violation; server code should catch that and re-read the existing order.
- Historical orders backfilled with token hashes have no raw tokens, so guest lookup by token is unavailable for them.
- `default_address` has no DB shape validation.
- Automated tests for auth, RLS, pricing, and admin access are still limited.

## 9. Useful verification queries

```sql
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;
```

```sql
select tablename, policyname
from pg_policies
where schemaname = 'public'
order by tablename, policyname;
```

```sql
select filename, applied_at
from public.neon_migrations
order by filename;
```

```sql
select p.proname, pg_get_function_identity_arguments(p.oid) as args
from pg_proc p
where p.pronamespace = 'public'::regnamespace
  and p.proname in ('place_order', 'is_admin', 'get_order_by_number', 'restore_stock')
order by p.proname;
```
