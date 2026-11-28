# Supabase Setup for Mikucharms

Follow this once for a new Supabase project, then use the same project for local development and production unless you want separate Preview/Production databases.

## 1. Create the Supabase project

1. Go to Supabase and create a new project.
2. Save the database password somewhere safe.
3. Wait until the project status is **Ready**.
4. Open **Project Settings > API**. Copy these values:
   - **Project URL**
   - **publishable key** (or **anon / public key** if that is what your dashboard shows)
   - **service_role key**

Never put the `service_role` key in a `NEXT_PUBLIC_*` variable or anywhere client-side.

## 2. Apply the database migrations

### Preferred: Supabase CLI

From the project root:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npm run db:push
```

The project ref is the long ID in your Supabase project URL, for example `https://supabase.com/dashboard/project/PROJECT_REF`.

### Alternative: Supabase SQL Editor

Open **SQL Editor** in Supabase and run these files in this exact order:

1. `supabase/migrations/20261126000000_core_schema.sql`
2. `supabase/migrations/20261126000100_rls.sql`
3. `supabase/migrations/20261126000200_functions.sql`
4. `supabase/migrations/20261127000000_phase0_security.sql`

Run them one at a time. Do not skip the Phase 0 migration. It is dated last and replaces earlier policies/functions with the hardened versions.

If you see `Cannot remove Stripe while stripe orders exist`, you are running the Phase 0 migration against a database that already has Stripe orders. For a fresh store, start with a fresh Supabase project.

## 3. Verify the database

Run this in the Supabase SQL Editor:

```sql
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;
```

All of these tables should exist and have `rowsecurity = true`:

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

Also check that policies exist:

```sql
select tablename, policyname
from pg_policies
where schemaname = 'public'
order by tablename, policyname;
```

Do not continue if the tables are missing or RLS is off.

## 4. Configure Supabase Auth URLs

Go to **Authentication > URL Configuration** and set:

- **Site URL**
  - Local: `http://localhost:3000`
  - Production: `https://your-domain.com`
- **Redirect URLs**
  - `http://localhost:3000/**`
  - `https://your-domain.com/**`
  - `https://your-domain.com/account`
  - `https://your-domain.com/reset-password`

The app uses `NEXT_PUBLIC_SITE_URL` for auth callbacks, so this value must match your deployed domain.

## 5. Seed sample data and create the first admin

Seeding is intentionally blocked when `NODE_ENV=production`, so run it locally, not in Vercel.

From the project root:

```bash
Copy-Item .env.example .env.local
```

Fill in `.env.local`:

```env
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
CART_SESSION_SECRET=REPLACE_WITH_32_PLUS_RANDOM_CHARACTERS
SEED_ADMIN_EMAIL=admin@yourdomain.com
SEED_ADMIN_PASSWORD=A_LONG_RANDOM_PASSWORD
```

Generate a cart secret with:

```bash
node -e 'console.log(require("crypto").randomBytes(32).toString("hex"))'
```

Then run:

```bash
npm run seed
```

After seeding:

1. Sign in with the seed admin email.
2. Change the password immediately.
3. Enable MFA for the admin account in Supabase Auth settings.

If you do not want the seed script to create an admin, leave both `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` empty. To promote an existing user instead, run this in the SQL Editor:

```sql
update public.profiles
set role = 'admin'
where id = (
  select id
  from auth.users
  where email = 'you@example.com'
);
```

Use this only for an account you control, then enable MFA.

## 6. Add environment variables in Vercel

In Vercel, open **Project > Settings > Environment Variables** and add:

- `NEXT_PUBLIC_SITE_URL`
  - Example: `https://mikucharms.vercel.app` or your custom domain.
- `NEXT_PUBLIC_SUPABASE_URL`
  - From **Supabase Project Settings > API > Project URL**.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
  - From **Supabase Project Settings > API > publishable key**.
  - If your dashboard shows only `anon / public key`, use `NEXT_PUBLIC_SUPABASE_ANON_KEY` instead.
- `SUPABASE_SERVICE_ROLE_KEY`
  - From **Supabase Project Settings > API > service_role key**.
  - Server-only. Never use a `NEXT_PUBLIC_` prefix.
- `CART_SESSION_SECRET`
  - Random string of at least 32 characters.
  - Use a different value from local development.

Do **not** add `SEED_ADMIN_EMAIL` or `SEED_ADMIN_PASSWORD` to Vercel. Seeding is blocked in production.

After adding or changing environment variables, redeploy the Vercel project. `NEXT_PUBLIC_*` values are baked into the client bundle at build time.

## 7. Recommended Vercel build settings

- **Framework Preset:** `Next.js`
- **Root Directory:** blank / repository root
- **Build Command:** `npm run build`
- **Install Command:** `npm ci`
- **Output Directory:** `.next`
- **Node.js Version:** `22.x`

## 8. Final checks before launch

- [ ] All four migrations applied.
- [ ] All 14 public tables have RLS enabled.
- [ ] Policies exist on all public tables.
- [ ] Supabase Auth Site URL and Redirect URLs match production.
- [ ] Vercel has all five required environment variables.
- [ ] No `service_role` key is exposed to the browser.
- [ ] First admin exists, uses a strong password, and has MFA enabled.
- [ ] Test signup, login, cart, checkout, and admin access.

## Security notes

- Never commit `.env.local`, `.env`, or any real Supabase keys.
- Only the publishable/anon key may be public. The service role key stays server-side.
- Use a separate Supabase project for Preview deployments if possible.
- Keep RLS enabled; do not disable it to fix query errors.
- The current in-memory rate limiter is not enough for multi-instance production traffic; move it to a shared store before scaling.
