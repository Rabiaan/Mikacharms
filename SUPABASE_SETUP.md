# Neon Setup for Mikucharms

This file keeps its historical name but supersedes the former Supabase setup guide. The active backend is Neon Postgres with Neon Auth. Supabase project URLs, keys, CLI login, and SQL editor instructions are no longer part of setup.

## 1. Link the Neon project

Link the repository to your Neon project and production branch with `neon init`. Project identifiers, branch identifiers, and database names belong in local CLI context or the dashboard, not in tracked documentation. Do not copy connection values or secrets into tracked documentation.

From the repository root:

```bash
neon init
```

Follow the CLI prompts to link the repository to the intended project and branch. If the CLI creates local config that contains environment-specific values, keep it out of tracked files.

Use `neon deploy` for CLI-managed branch/schema changes:

```bash
neon deploy
```

The checked-in SQL under `neon/migrations/` is applied by the project script described below.

## 2. Configure the environment

Copy the template locally:

```bash
cp .env.example .env.local
```

Set values from the Neon dashboard and your secret manager. Values are intentionally not shown here. Use only these variable names:

- `DATABASE_URL`
- `DATABASE_URL_UNPOOLED`
- `NEON_AUTH_BASE_URL`
- `NEON_AUTH_COOKIE_SECRET`
- `NEON_AUTH_JWKS_URL`
- `NEON_BRANCH`
- `NEON_BRANCH_ID`
- `NEON_FUNCTION_HOST_SUFFIX`
- `NEXT_PUBLIC_SITE_URL`
- `SEED_ADMIN_EMAIL` (optional, local seeding only)

Only `NEXT_PUBLIC_SITE_URL` is browser-safe. Keep every other value server-only in local development and in the deployment secret store. Never commit local env files or paste values into issues, chat, or docs.

## 3. Apply migrations

```bash
npm run db:neon:migrate
```

The runner applies sorted SQL files in `neon/migrations/` and records them in `public.neon_migrations`:

- `0001_core.sql`
- `0002_functions.sql`
- `0003_app_role.sql`

The current runner records `0001_core.sql` without executing it. When provisioning a brand-new branch, confirm the core schema exists before running the later migrations.

Do not use old SQL files outside `neon/migrations/` for the active setup, and do not add old API-role or provider-specific migrations back into the active path.

## 4. Verify the database

Run these in the Neon SQL editor against the target branch:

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

All 14 application tables should exist with RLS enabled, and the migration filenames should be recorded. Do not continue if the tables are missing or RLS is off.

## 5. Configure Neon Auth

Neon Auth is hosted and reached through the catch-all route `src/app/api/auth/[...path]/route.ts`. Set `NEXT_PUBLIC_SITE_URL` to the deployed site URL so auth callbacks resolve correctly. There is no Supabase redirect configuration.

Neon Managed Auth does not provide MFA in this setup. `/admin` checks the authenticated user and the server-side role, then fails closed with no store data displayed. Do not re-enable admin data access until MFA is implemented and enforced server-side.

## 6. Seed local data

Seeding is a local/development step; do not include it in production deployment commands.

```bash
npm run db:neon:seed
```

The seed loads catalog data, categories, shipping, store settings, and coupons. If `SEED_ADMIN_EMAIL` is set, it promotes that existing Neon Auth user to `admin`; it does not create a user, password, or credential value.

Passwords cannot be migrated from Supabase. Users must sign up or reset their password through Neon Auth. Do not store, export, or document password values or hashes.

## 7. Add environment variables to deployment

In your deployment provider's environment settings, add the variable names from section 2 with values from the Neon dashboard and secret manager. Redeploy after changing configuration.

Recommended build settings:

- **Framework Preset:** `Next.js`
- **Root Directory:** repository root
- **Install Command:** `npm ci`
- **Build Command:** `npm run build`
- **Output Directory:** `.next`

## 8. Final checks before launch

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

- [ ] `neon init` and `neon deploy` were run for the intended project/branch.
- [ ] `npm run db:neon:migrate` recorded all three migration files.
- [ ] All 14 application tables have RLS enabled and policies exist.
- [ ] Neon Auth callback URLs match the deployed site.
- [ ] No secret values are present in tracked files or the client bundle.
- [ ] Admin fails closed because Managed Auth does not provide MFA.
- [ ] Signup, login, cart, checkout, order lookup, and admin denial were tested.

## Security notes

- Keep RLS enabled; do not disable it to fix query errors.
- Never put secrets in public variables or tracked docs.
- Do not log connection strings, auth secrets, tokens, or user credentials.
- The current in-memory rate limiter is not enough for multi-instance production traffic; move it to a shared store before scaling.
