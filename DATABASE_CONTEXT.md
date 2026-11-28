# DATABASE_CONTEXT — Mikucharms

This file is the persistent database context for future coding agents. Read it before changing Supabase schema, auth, checkout, RLS, or environment configuration.

Last verified: 2026-11-28.

## 1. Supabase project

- Project name: `mikucharms`
- Project ref: `fabtxhzlnpirivuoqiay`
- Dashboard: `https://supabase.com/dashboard/project/fabtxhzlnpirivuoqiay`
- Supabase URL: `https://fabtxhzlnpirivuoqiay.supabase.co`
- Organization ID: `ygpdmmmctahrqiafrafy`
- Region: Northeast Asia (Tokyo)
- CLI: logged in and linked to this project from the repo root
- CLI link metadata lives in `supabase/.temp/`, which is gitignored

Credential values are intentionally not stored in this file. See “Credentials” below.

## 2. Credentials and environment variables

### Browser-safe public values

These are set in `.env.local` locally and must be set in Vercel:

- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

`NEXT_PUBLIC_SUPABASE_ANON_KEY` is also set locally as a legacy fallback. The app prefers the publishable key. Prefer the publishable key in Vercel; only use the anon key route if the dashboard does not provide a publishable key.

### Server-only values

These must never use `NEXT_PUBLIC_*` and must never be committed:

- `SUPABASE_SERVICE_ROLE_KEY`
- `CART_SESSION_SECRET`

As of the last check, both `SUPABASE_SERVICE_ROLE_KEY` and `CART_SESSION_SECRET` are present in local `.env.local`. Both must also be set in Vercel for production. Do not paste them into chat, source files, or tracked docs.

### Local database password

- `SUPABASE_DB_PASSWORD` is stored only in gitignored `.env.local`.
- It is for direct Postgres/CLI recovery only; the Next.js app does not use it.
- Do not add it to Vercel or any tracked file.

### Admin credentials

- Admin email and password are stored only in gitignored `.env.local` as `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`.
- Do not copy those values into this file, README, SUPABASE_SETUP.md, or any tracked file.
- Do not add `SEED_ADMIN_EMAIL` or `SEED_ADMIN_PASSWORD` to Vercel; seeding is blocked in production.
- As of 2026-11-28, the admin account exists with `profileRole=admin`; `adminUserId=9c0dedb1-4a46-46c9-8824-52028c30886b`.
- It was created through Supabase Auth admin API using the service-role key. Do not insert directly into `auth.users`.
- After first login, rotate the password and enable MFA before real use.

### Vercel variables

Set these in Vercel → Project → Settings → Environment Variables:

- `NEXT_PUBLIC_SITE_URL` — deployed app URL, no trailing slash
- `NEXT_PUBLIC_SUPABASE_URL` — the Supabase URL above
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — publishable key from Supabase dashboard
- `SUPABASE_SERVICE_ROLE_KEY` — server-only secret/service key
- `CART_SESSION_SECRET` — random string of at least 32 characters

Generate `CART_SESSION_SECRET` locally:

```bash
node -e 'console.log(require("crypto").randomBytes(32).toString("hex"))'
```

For bulk import, use gitignored `.env.vercel.local` from the repo root. It contains only the five variables above: real local values except `NEXT_PUBLIC_SITE_URL`, which must be replaced with the deployed Vercel URL before upload. Do not upload `.env.local` (contains local-only/admin/DB credentials) or `.env.example` (placeholders only).

Redeploy after changing environment variables because `NEXT_PUBLIC_*` values are baked at build time.

## 3. Migration state

All five migrations are applied locally and remotely:

1. `supabase/migrations/20261126000000_core_schema.sql`
2. `supabase/migrations/20261126000100_rls.sql`
3. `supabase/migrations/20261126000200_functions.sql`
4. `supabase/migrations/20261127000000_phase0_security.sql`
5. `supabase/migrations/20261128000000_api_role_grants.sql`

Verification command:

```bash
npx supabase migration list --linked
```

Expected: all five local and remote timestamps match.

`20261128000000_api_role_grants.sql` fixes a discovered production issue: API roles had no table grants, so RLS policies existed but `service_role`, `anon`, and `authenticated` could not read table rows. It grants least-privilege access while keeping RLS as the row-level control.

Phase 0 is authoritative. It drops all earlier policies on the 14 public tables, drops/replaces several functions, narrows `payment_method` to `cod`, and adds checkout security columns.

Migration fixes already applied to the repo:

- Function parameters with defaults were moved after required parameters.
- `pg_policies` field names use `tablename` and `policyname`.
- Crypto calls are schema-qualified as `extensions.digest(...)` and `extensions.gen_random_bytes(...)` because Supabase installs `pgcrypto` in the `extensions` schema.

Do not reintroduce Stripe enum values through an ad hoc edit. Phase 0 intentionally aborts if `orders.payment_method::text = 'stripe'` rows exist:

`Cannot remove Stripe while stripe orders exist`

## 4. Verified remote state

RLS is enabled on all 14 public tables:

- `profiles`
- `categories`
- `products`
- `product_variants`
- `carts`
- `cart_items`
- `orders`
- `order_items`
- `coupons`
- `coupon_redemptions`
- `shipping_zones`
- `shipping_rates`
- `store_settings`
- `order_events`

Each table has at least one policy.

Verified table grants after `20261128000000_api_role_grants.sql`:

- `service_role`: all privileges on all public tables and sequences.
- `anon`: select on `categories`, `products`, `product_variants`, `shipping_zones`, `shipping_rates`, `store_settings`.
- `authenticated`: select on those public tables plus `profiles`, `orders`, `order_items`, `order_events`, `coupons`, `coupon_redemptions`.
- `authenticated`: select/insert/update/delete on `carts` and `cart_items`; RLS restricts those rows to the owner.

Functions after final migration include:

- `public.place_order(p_idempotency_key uuid, p_email text, p_shipping_address jsonb, p_user_id uuid default null, p_session_id_hash text default null, p_phone text default null, p_shipping_method text default null, p_payment_method public.payment_method default 'cod', p_coupon_code text default null, p_notes text default null)`
- `public.get_order_by_number(p_order_number text)`
- `public.get_order_by_lookup_token(p_order_number text, p_lookup_token text)`
- `public.is_admin()`
- `public.validate_coupon(p_code text, p_subtotal numeric)`
- `public.merge_guest_cart(p_user_id uuid, p_session_id_hash text)`
- `public.restore_stock(p_order_id uuid, p_status public.order_status default 'cancelled')`

## 5. Final enums

- `public.user_role`: `admin`, `customer`
- `public.order_status`: `pending`, `confirmed`, `processing`, `shipped`, `delivered`, `cancelled`, `refunded`
- `public.payment_status`: `pending`, `paid`, `failed`, `refunded`
- `public.payment_method`: `cod` only after Phase 0
- `public.coupon_type`: `percent`, `fixed`

## 6. Table inventory

### `public.profiles`

- `id uuid primary key references auth.users(id) on delete cascade`
- `full_name text not null default ''`
- `phone text`
- `role public.user_role not null default 'customer'`
- `default_address jsonb`
- `created_at`, `updated_at`
- Role changes are guarded by `profiles_role_guard`; only `service_role` can assign/change roles.

### `public.categories`

- `id uuid primary key default gen_random_uuid()`
- `name text not null`
- `slug text not null unique`
- `image text`
- `parent_id uuid references categories(id) on delete set null`
- `is_active boolean not null default true`
- `sort_order integer not null default 0`
- `created_at`, `updated_at`
- Constraint: `categories_parent_not_self`

### `public.products`

- `id uuid primary key default gen_random_uuid()`
- `name text not null`
- `slug text not null unique`
- `description text not null default ''`
- `price numeric(12,2) not null check (price >= 0)`
- `compare_at_price numeric(12,2)` with non-negative check
- `sku text not null unique`
- `stock integer not null default 0 check (stock >= 0)`
- `category_id uuid references categories(id) on delete set null`
- `images text[] not null default '{}'`
- `is_active boolean not null default false`
- `is_featured boolean not null default false`
- `meta_title`, `meta_description`
- `created_at`, `updated_at`

### `public.product_variants`

- `id uuid primary key default gen_random_uuid()`
- `product_id uuid not null references products(id) on delete cascade`
- `option_name text not null`
- `option_value text not null`
- `price_override numeric(12,2)` with non-negative check
- `stock integer not null default 0 check (stock >= 0)`
- `sku text unique`
- `created_at`, `updated_at`
- Unique: `(product_id, option_name, option_value)`

### `public.carts`

- `id uuid primary key default gen_random_uuid()`
- `user_id uuid unique references profiles(id) on delete cascade`
- `session_id text unique`
- `created_at`, `updated_at`
- Constraint: exactly one of `user_id` or `session_id`
- Guest `session_id` is expected to be a lowercase 64-hex hash, not a raw session ID.

### `public.cart_items`

- `id uuid primary key default gen_random_uuid()`
- `cart_id uuid not null references carts(id) on delete cascade`
- `product_id uuid not null references products(id) on delete cascade`
- `variant_id uuid references product_variants(id) on delete set null`
- `quantity integer not null check (quantity > 0)`
- Phase 0 also enforces `quantity between 1 and 100`
- `created_at`, `updated_at`
- Unique product/variant per cart via coalesced variant UUID index

### `public.orders`

- `id uuid primary key default gen_random_uuid()`
- `order_number text not null unique`
- `user_id uuid references profiles(id) on delete set null`
- `email text not null`
- `phone text`
- `shipping_address jsonb not null`
- `shipping_method text`
- `subtotal`, `shipping_fee`, `discount`, `total` as `numeric(12,2)` with non-negative checks
- `payment_method public.payment_method not null default 'cod'`
- `payment_status public.payment_status not null default 'pending'`
- `order_status public.order_status not null default 'pending'`
- `coupon_code`, `notes`
- `created_at`, `updated_at`
- Phase 0 added `lookup_token_hash text`, `lookup_token_expires_at timestamptz`, `idempotency_key uuid`
- Unique indexes on `lookup_token_hash` and `idempotency_key` where non-null
- Caller must lower/trim email; `orders_email_format` enforces lowercase stored values.

### `public.order_items`

- Purchase-time snapshot table.
- `id`, `order_id`, `product_id`, `variant_id`, `name`, `sku`, `price`, `quantity`, `image`, `options`, `created_at`
- Product/variant foreign keys use `on delete set null`; order uses `on delete cascade`.

### `public.coupons`

- `id`, `code unique`, `type`, `value`, `min_order`, `usage_limit`, `used_count`, `expires_at`, `is_active`, `created_at`, `updated_at`
- Percent coupons cannot exceed `100`.
- Code format is enforced in functions, not by a DB check: `^[A-Z0-9_-]{3,40}$`.

### `public.coupon_redemptions`

- `id`, `coupon_id`, `order_id`, `user_id`, `created_at`
- Unique `(coupon_id, order_id)`

### `public.shipping_zones`

- `id`, `name`, `regions text[]`, `is_active`, `sort_order`, `created_at`, `updated_at`

### `public.shipping_rates`

- `id`, `zone_id`, `name`, `flat_fee`, `free_shipping_threshold`, `estimated_days`, `is_active`, `created_at`, `updated_at`
- Parent zone uses `on delete cascade`.

### `public.store_settings`

- Singleton row: `id boolean primary key default true check (id)`
- `store_name text not null default 'MIKUCHARMS'`
- `logo_url`, `contact_email`, `contact_phone`, `address`, `currency`, `tax_rate`, `cod_enabled`, `updated_at`
- `stripe_enabled` was dropped by Phase 0.
- Do not add secret/payment-provider columns here; this table is publicly readable.

### `public.order_events`

- `id`, `order_id`, `order_status`, `payment_status`, `note`, `created_by`, `created_at`
- Written by `place_order` (`Order placed`) and `restore_stock` (`Stock restored`).
- Direct order status updates do not automatically create events.

## 7. Final RLS policies

- `profiles`: `profiles_select_own_or_admin`, `profiles_update_own_or_admin`
- `categories`: `categories_public_read`, `categories_admin_all`
- `products`: `products_public_read`, `products_admin_all`
- `product_variants`: `variants_public_read`, `variants_admin_all`
- `carts`: `carts_own`
- `cart_items`: `cart_items_own`
- `orders`: `orders_own_select`, `orders_admin_all`
- `order_items`: `order_items_own_select`, `order_items_admin_all`
- `coupons`: `coupons_admin_all`
- `coupon_redemptions`: `coupon_redemptions_admin_all`
- `shipping_zones`: `shipping_zones_public_read`, `shipping_zones_admin_all`
- `shipping_rates`: `shipping_rates_public_read`, `shipping_rates_admin_all`
- `store_settings`: `store_settings_public_read`, `store_settings_admin_all`
- `order_events`: `order_events_own_select`, `order_events_admin_all`

Notes:

- There are no anon policies for carts/cart_items; guest checkout goes through service-role server code.
- There is no direct anon/authenticated order insert policy; checkout goes through `place_order`.
- Previous `profiles_admin_insert` was dropped and not recreated.

## 8. Function security model

Service-role-only final functions:

- `place_order`
- `validate_coupon`
- `merge_guest_cart`
- `restore_stock`
- `generate_order_number`
- `is_valid_shipping_address`
- Trigger-only revoked functions: `set_updated_at`, `handle_new_user`, `prevent_profile_role_change`, `generate_order_lookup_token`

Authenticated functions:

- `is_admin()`
- `get_order_by_number(p_order_number text)`

Public/anon-accessible function:

- `get_order_by_lookup_token(p_order_number text, p_lookup_token text)`

All final custom functions pin `set search_path = public`, except `set_updated_at()` which only assigns `now()` and is trigger-only.

## 9. Checkout/security behavior

- Prices, discounts, shipping, totals, stock checks, and order status are server-side only.
- `place_order` requires an idempotency key and returns `duplicate = true` for existing keys.
- Guest sessions are hashed; do not pass raw session IDs to DB functions.
- Raw lookup tokens are 64 lowercase hex chars and are only returned once by `place_order`; only their SHA-256 hash is stored.
- Lookup tokens expire after 30 days.
- Order numbers are readable identifiers, not access credentials.
- Stock decrements use atomic conditional updates and lock rows.
- Coupon redemption is locked and counted in the same function.
- `restore_stock` is idempotent for `cancelled`/`refunded` orders.

## 10. Important caveats before future changes

- Do not call service-role-only SECURITY DEFINER functions from browser code.
- Server code must derive `p_user_id` from the authenticated session; never accept it from the client.
- Changing order status directly bypasses stock restoration and `order_events`; use trusted server logic.
- Public token lookup has no DB rate limit; rate-limit it at the HTTP layer.
- Concurrent identical idempotency keys can still hit unique-index violation `23505`; server code should catch that and re-read the existing order.
- Historical orders backfilled with token hashes have no raw tokens, so guest lookup by token is unavailable for them.
- `default_address` has no DB shape validation.
- `is_valid_shipping_address` allows extra JSON keys.
- `extensions.digest` and `extensions.gen_random_bytes` assume Supabase’s `extensions` schema layout.
- The storefront still uses static products from `src/lib/products.ts`; DB product images are not yet rendered on the storefront.
- Admin product/image-picker work is still pending.
- Automated tests for auth, RLS, pricing, and admin access do not exist yet.

## 11. Useful verification queries

Check RLS:

```sql
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;
```

Check policies:

```sql
select tablename, policyname
from pg_policies
where schemaname = 'public'
order by tablename, policyname;
```

Check admin count:

```sql
select count(*) as admin_count
from public.profiles
where role = 'admin';
```

Check final function signatures:

```sql
select p.proname, pg_get_function_identity_arguments(p.oid) as args
from pg_proc p
where p.pronamespace = 'public'::regnamespace
  and p.proname in ('place_order', 'is_admin', 'get_order_by_number', 'restore_stock')
order by p.proname;
```
