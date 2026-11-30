# MIKUCHARMS — Full Combined Audit Report

> **Historical notice (2026-11-30):** This report records the 2026-11-27 Supabase-era audit. Supabase-specific findings, paths, roles, and evidence below are historical and may no longer describe the current implementation, which uses Neon Postgres + Neon Auth. No new findings are added here; revalidate each item before treating it as open.

- **Audit date:** 2026-11-27
- **Target:** `D:\Web-Projects\Mikucharms\vanilla-site-backup`
- **Source state:** No Git repository; working tree reviewed as-is. Generated `.next/` and `tsconfig.tsbuildinfo` were present, and `npm run build` regenerated `.next/` during verification.
- **Scope:** Security/backend, SEO/GEO, UI/accessibility, code quality/maintainability, configuration, build health.
- **Method:** Read-only source inspection plus local trusted checks (`npm run lint`, `npm run typecheck`, `npm run build`). No live site, database, Supabase project settings, deployed headers, WAF, GSC/GA4/CrUX/Lighthouse, or external API was probed.
- **Secrets policy:** Credential values found in source are intentionally not reproduced in this report.

---

## 1. Executive summary

The project has a strong foundation: RLS is enabled on every application table, `SECURITY DEFINER` functions use a pinned `search_path`, order placement is transactional with row locks and stock checks, TypeScript strict mode is on, and lint/typecheck/build all pass. The homepage also has basic semantic landmarks, `lang="en"`, viewport metadata, and alt text on all images.

However, the codebase is **not ready for public launch**. The most serious issues are:

1. Plaintext WooCommerce API credentials in a non-ignored planning file.
2. Anonymous order lookup that exposes customer PII using predictable order numbers plus email.
3. Admin role assignment is not guarded on `INSERT`.
4. Guest carts and orders are authorized by a raw bearer `session_id` with no server binding or expiry.
5. `place_order` ignores `store_settings`, allowing disabled payment methods to create stock-decrementing orders.
6. The UI is almost entirely non-functional: 71 focusable buttons have no handlers.
7. No crawlable product/category routes, no canonical, no sitemap/robots files, no structured data, and a duplicate homepage surface.
8. Multiple high-impact accessibility failures: insufficient contrast, removed focus rings, hover-only controls, and a non-modal-decorated modal without a focus trap.
9. Contradictory architecture docs and a false “copied verbatim” invariant.
10. Backend scaffolding exists but is not wired into the rendered UI.

### Source-proxy scorecard

These are evidence-based estimates, not certified scores. Live scores require deployment data.

| Area | Score | Confidence | Summary |
|---|---:|---|---|
| Security & backend | 58/100 | Medium | Good RLS/SQL structure; high-severity authorization and PII issues. |
| SEO / GEO | 36/100 | Low | Basic metadata and SSR help; discovery, canonical, schema, routes, and images are weak. |
| UI / accessibility | 42/100 | Medium | Strong semantics in places; focus, contrast, modal, and inert controls are major blockers. |
| Code quality / maintainability | 55/100 | High | Build passes; docs, duplication, dead code, and weak env/type boundaries. |
| Build health | 85/100 | High | `lint`, `typecheck`, and `build` all pass. |
| **Overall** | **48/100** | **Medium** | **Remediate before launch.** |

### Launch blockers

- Rotate and remove the exposed WooCommerce credentials.
- Fix anonymous order lookup and admin role insertion.
- Enforce payment configuration and guest-cart ownership server-side.
- Wire or remove the unused Supabase backend before presenting this as a storefront.
- Add a canonical homepage and remove the duplicate static surface.
- Restore visible focus, fix contrast, and make hover-only controls keyboard visible.
- Implement or de-focus the 71 inert buttons.
- Add sitemap/robots and real crawlable product/category routes before SEO work matters.

---

## 2. Verification results

| Check | Command | Result |
|---|---|---|
| Lint | `npm run lint` | Pass, no findings |
| Typecheck | `npm run typecheck` | Pass, no type errors |
| Build | `NEXT_TELEMETRY_DISABLED=1 npm run build` | Pass; `/` is dynamic (`ƒ`), `/_not-found` static |
| Installed npm | `npm --version` | `11.6.2`, matches `package.json:5` |
| Font asset | `Test-Path font\Qilgabe.otf` | `True` |
| Secret scan (targeted) | `Select-String` with redacted output | Plaintext key material at `wordpress-headless-plan.txt:127`, `:128`, `:130`, `:131` |
| Git history | `git rev-parse --is-inside-work-tree` | Not a Git repository; history review unavailable |

Build output:

```text
Route (app)                 Size  First Load JS
┌ ƒ /                      29.7 kB  132 kB
└ ○ /_not-found             991 B   104 kB
+ First Load JS shared by all 103 kB
```

---

## 3. Consolidated findings

Severity key: **Critical** = live compromise or takeover; **High** = explicit control defeated or launch-blocking; **Medium** = meaningful weakness with limited or conditional impact; **Low** = hardening/maintenance; **needs-validation** = cannot be resolved from source alone.

---

### 3.1 Security and backend

#### SEC-01 — Plaintext WooCommerce REST credentials in project documentation
- **Severity:** High (Critical if keys are live and endpoint reachable)
- **Confidence:** High
- **Evidence:** `wordpress-headless-plan.txt:127-131` contains plaintext `ck_`/`cs_` credential material; `PROJECT-STATUS.md:22` states API keys are stored there; `.gitignore:1-10` does not exclude that file. Values are intentionally omitted here.
- **Impact:** Anyone with file/repository/backup access may gain full read/write WooCommerce API access if the backend is reachable. Credential reuse increases blast radius.
- **Fix:** Revoke/rotate both keys immediately, delete values from the file, purge from backups/history, add `wordpress-headless-plan.txt` to `.gitignore` until cleaned, and add a pre-commit secret scan.
- **Validation:** Live status of keys is **needs-validation**; do not probe the live API.

#### SEC-02 — Anonymous order lookup leaks customer PII
- **Severity:** High
- **Confidence:** High for source path; exploitability depends on deployment throttling
- **Evidence:** `supabase/migrations/20261126000200_functions.sql:451-514` returns email, phone, shipping address, totals, payment/order status, and item details. Match condition at `:507-512` accepts email plus order number, or `auth.uid()`, or admin. `anon` execute is granted at `:521`. Order numbers are sequential and date-prefixed at `:1-14`.
- **Impact:** For a known email, an attacker can enumerate `MK-YYYYMMDD-NNNNNN` values and retrieve another customer’s PII. This defeats the intended email-based ownership check.
- **Fix:** Remove the anonymous email path. Require `auth.uid() = o.user_id`, or issue a high-entropy per-order lookup token stored server-side and revoke `anon` execute on `get_order_by_number`.
- **Validation:** Rate limits/WAF are **needs-validation**.

#### SEC-03 — Admin role assignment is not guarded on `INSERT`
- **Severity:** High
- **Confidence:** High for code gap; Medium for exploitability
- **Evidence:** `20261126000000_core_schema.sql:259-279` creates a `BEFORE UPDATE` role guard only. `20261126000100_rls.sql:25-27` permits authenticated self-insert into `public.profiles` with `id = auth.uid()`.
- **Impact:** If a profile row is absent (pre-migration user, failed trigger, admin deletion), a user can insert their own profile with `role = 'admin'` and gain admin-only access to products, orders, coupons, settings, and events.
- **Fix:** Change the trigger to `BEFORE INSERT OR UPDATE`, initialize/check `NEW.role` on insert, and remove `id = auth.uid()` from `profiles_admin_insert` so only trusted/server paths insert profiles.
- **Validation:** Whether any live profile rows are missing is **needs-validation**.

#### SEC-04 — Guest cart/order functions authorize solely on a bearer `session_id`
- **Severity:** High
- **Confidence:** High for design gap; Medium for practical exploitation
- **Evidence:** `20261126000200_functions.sql:54-66` selects a guest cart by raw `session_id`; `:333-385` merges/deletes carts by the same value. `place_order` is granted to `anon` at `:518`. `carts.session_id` is plain unique text at `20261126000000_core_schema.sql:64-71`; client generator is `crypto.randomUUID()` at `src/lib/utils.ts:24-26`.
- **Impact:** Anyone who learns a guest session ID can place an order against that cart, merge it into their account, or delete it. There is no expiry, rotation, server binding, or ownership proof beyond the string.
- **Fix:** Use a server-issued, signed, expiring HttpOnly cookie; verify it inside the `SECURITY DEFINER` functions; revoke `anon` execute on `place_order`; route checkout through a server endpoint; rotate the session ID on login.
- **Validation:** No client code currently stores/transmits the ID; storage mechanism is **needs-validation**.

#### SEC-05 — `place_order` ignores store payment configuration
- **Severity:** High
- **Confidence:** High
- **Evidence:** `20261126000000_core_schema.sql:167-179` defines `cod_enabled` and `stripe_enabled`; `scripts/seed.ts:335-349` sets `stripe_enabled: false`; `README.md:14` says Stripe is unimplemented. `20261126000200_functions.sql:16-286` accepts `p_payment_method` and inserts it at `:203` without reading `store_settings`.
- **Impact:** A caller can submit `p_payment_method='stripe'` while Stripe is disabled, creating an order that looks unpaid while stock is decremented at `:251-267`. COD can likewise be selected when disabled.
- **Fix:** Inside `place_order`, read `store_settings` and reject disabled payment methods. Remove `stripe` from the enum until payment confirmation exists.
- **Validation:** None needed for the code gap.

#### SEC-06 — Authorization depends on session-settable JWT role claim with unsafe fallback
- **Severity:** Medium
- **Confidence:** Medium
- **Evidence:** `20261126000000_core_schema.sql:266-271` uses `coalesce(current_setting('request.jwt.claim.role', true), current_user::text, '')` and allowlists `postgres`. `20261126000200_functions.sql:46-52` and `:399-407` repeat the role-claim pattern.
- **Impact:** In a `SECURITY DEFINER` context, `current_user` is the function owner. Any path that can clear/set that GUC could weaken role-change or order authorization checks.
- **Fix:** Use `auth.uid()`/`auth.role()` explicitly, remove `postgres` from allowlists, and make the role guard `SECURITY INVOKER` using `session_user`.
- **Validation:** No SQL-injection sink was found; reachability is **needs-validation**.

#### SEC-07 — Placeholder admin password accepted by seed flow
- **Severity:** Medium (High if template was used unchanged)
- **Confidence:** High
- **Evidence:** `.env.example:8-9` contains a known placeholder email/password; `src/lib/env.ts:13-16` only requires `min(8)`; `scripts/seed.ts:52-73` creates the user and promotes it to admin; `README.md:25-31`, `:47-51` document the flow.
- **Impact:** Copying the template and seeding creates an admin account with a publicly known password.
- **Fix:** Reject known placeholder passwords in `getSeedEnv`, generate a random password when absent, or force password reset on first login.
- **Validation:** Deployment state is **needs-validation**.

#### SEC-08 — Anonymous order creation with weak input validation and no rate limiting
- **Severity:** Medium
- **Confidence:** High
- **Evidence:** `20261126000200_functions.sql:518` grants `place_order` to `anon`; `:58-60` only checks that email contains `@`; `:177-206` inserts arbitrary phone/address/notes; `20261126000000_core_schema.sql:92`, `:101-102` leave JSONB/text unconstrained.
- **Impact:** Order spam, stock consumption, arbitrary PII, and unbounded notes/address values.
- **Fix:** Add strict email/length checks, JSONB shape validation, and `notes` caps in SQL or a server route. Require authenticated checkout or rate-limit.
- **Validation:** Gateway throttling is **needs-validation**.

#### SEC-09 — Helper functions are not explicitly revoked from `PUBLIC`
- **Severity:** Medium
- **Confidence:** Medium
- **Evidence:** `20261126000000_core_schema.sql:246-257` defines `is_admin(uuid)`. `20261126000200_functions.sql:3-14` defines `generate_order_number()`. The revoke/grant block at `:516-521` covers only `restore_stock` and four caller-facing RPCs.
- **Impact:** Anon callers may enumerate admin user IDs and advance/enumerate the order-number sequence.
- **Fix:** `REVOKE EXECUTE ... FROM PUBLIC` for both helpers; grant only to roles that need them.
- **Validation:** PostgREST exposure defaults are **needs-validation**.

#### SEC-10 — Guest cart merge can exceed stock before checkout
- **Severity:** Low
- **Confidence:** Medium
- **Evidence:** `20261126000200_functions.sql:366-381` sums quantities without stock or integer-bound checks; stock is checked later at `:95-107`.
- **Impact:** Carts can hold more units than exist; failure is deferred to checkout and large values risk integer overflow.
- **Fix:** Clamp or reject merged quantities against available stock and integer bounds inside `merge_guest_cart`.

#### SEC-11 — `restore_stock` audit event records stale payment status; coupon decremented by mutable code
- **Severity:** Low
- **Confidence:** High
- **Evidence:** `20261126000200_functions.sql:439-447` updates payment status to refunded but inserts `v_order.payment_status` (pre-update). `:433-437` decrements coupon by `code`.
- **Impact:** Audit trail can disagree with order state; changed/reused codes can decrement the wrong coupon.
- **Fix:** Insert post-update status and decrement by `coupon_id`/redemption row.

#### SEC-12 — Silent cookie write failures in SSR client
- **Severity:** Low
- **Confidence:** High
- **Evidence:** `src/lib/supabase/server.ts:18-25` swallows all `cookieStore.set` exceptions. No `middleware.ts` or protected route exists.
- **Impact:** Token refresh failures are invisible; no session guard exists for future protected pages.
- **Fix:** Refresh sessions in middleware and rethrow outside contexts where Next.js forbids cookie writes.

#### SEC-13 — Unpinned Supabase CLI via `npx supabase@latest`
- **Severity:** Medium
- **Confidence:** High
- **Evidence:** `package.json:13-14`; `README.md:33-39`.
- **Impact:** Non-reproducible migrations and exposure to a compromised or breaking CLI release.
- **Fix:** Pin `@supabase/cli` as a devDependency with lockfile integrity, or pin an exact version in scripts.

#### SEC-14 — Server-secret env schema shares a module imported by client code
- **Severity:** Low
- **Confidence:** Medium
- **Evidence:** `src/lib/env.ts:9-16`, `:37-47`; `src/lib/supabase/client.ts:1-10` imports the shared env module; `src/lib/supabase/admin.ts:1-16` has no `server-only` guard. No secret was found in `.next/` or `public/`.
- **Impact:** Future client import of `createAdminClient()` could bundle the service-role key.
- **Fix:** Split server env into a separate module with `import "server-only"` and mark `admin.ts` server-only.

#### SEC-15 — Broad image remote pattern and no explicit security headers
- **Severity:** Low
- **Confidence:** High for config; headers are **needs-validation**
- **Evidence:** `next.config.mjs:8-14` allows `*.supabase.co`; no `headers()` config.
- **Impact:** Optimizer can proxy images from any Supabase subdomain; no repo-defined CSP/HSTS/frame headers.
- **Fix:** Restrict to the exact project host and add explicit security headers.

**Security positives:** RLS enabled on all 14 application tables (`20261126000100_rls.sql:1-14`); public reads limited to active rows (`:29-54`, `:110-124`); customer writes blocked on orders/events/coupons (`:77-108`, `:140-150`); `SECURITY DEFINER` functions pin `search_path`; `restore_stock` is least-privilege; order placement uses `FOR UPDATE` and conditional stock updates; signup metadata cannot grant admin; env validation with Zod; no real `.env` found; no service-role/JWT/WooCommerce pattern found in `.next/` or `public/`.

---

### 3.2 SEO and AI-search readiness

#### SEO-01 — Duplicate homepage surfaces with no canonical
- **Severity:** High
- **Confidence:** High for source; serving status **needs-validation**
- **Evidence:** `public/homepage.html:1-18` is a full document; `src/app/page.tsx:8-16`, `:20-28` extracts and injects its body into `/`; `src/app/layout.tsx:13-22` has no canonical.
- **Impact:** `/` and `/homepage.html` can serve near-identical content with different head contexts and no preferred URL.
- **Fix:** Choose one canonical URL, remove/redirect the static duplicate, and add canonical tags.

#### SEO-02 — Metadata gaps
- **Severity:** High
- **Confidence:** High
- **Evidence:** `src/app/layout.tsx:13-22` and `public/homepage.html:3-18` have title, description, and basic OG only. Counts: canonical 0, `og:image` 0, `twitter:*` 0, JSON-LD 0. `NEXT_PUBLIC_SITE_URL` at `.env.example:1` is unused in metadata.
- **Impact:** Weak URL consolidation, social previews, entity association, and machine readability.
- **Fix:** Add `metadataBase`, canonical, `og:url`, `og:image`, `og:siteName`, Twitter `summary_large_image`, and explicit robots policy.

#### SEO-03 — Discovery/crawler/agent files absent
- **Severity:** High for sitemap; Medium for others
- **Confidence:** High for source absence
- **Evidence:** No `robots.txt`, `sitemap.xml`, `sitemap.ts`, `llms.txt`, manifest, favicon, app icon, or OpenGraph image in root/`public`/`src/app`.
- **Impact:** No source sitemap for 5 seeded categories and 13 seeded products; no curated AI-agent content map. Absence of `robots.txt` means no source-level block, which is positive.
- **Fix:** Add `robots.txt` referencing `sitemap.xml`, generate a sitemap from real routes, add `llms.txt` if agent discoverability is desired, and add favicon/app icons.

#### SEO-04 — No crawlable product/category routes
- **Severity:** High
- **Confidence:** High
- **Evidence:** `public/homepage.html` contains 10 hardcoded product cards and 0 product/category URLs. `src/components/HomeAnimations.tsx:116-119` wires only menu interactions. Seed data has 13 products and 5 categories (`scripts/seed.ts:75-81`, `:92+`).
- **Impact:** Crawlers and agents cannot discover catalog entities, specs, prices, or availability. Filters, sort, dossiers, cart, and checkout have no crawlable destinations or handlers.
- **Fix:** Create `/collections/[slug]` and `/products/[slug]` routes from seeded data and use semantic links with crawlable fallbacks.

#### SEO-05 — No structured data
- **Severity:** High
- **Confidence:** High
- **Evidence:** `application/ld+json` count 0. Product-ready facts exist in `scripts/seed.ts:75-81`, `:92+`, `:335-346`.
- **Impact:** No `Organization`, `WebSite`, `ItemList`, `Product`, or `Offer` eligibility; no AI-readable product facts.
- **Fix:** Add `Organization`/`WebSite` plus homepage `ItemList`; add `Product` + `Offer` only on real product URLs with real images, currency, availability, and SKU. Do not emit `AggregateRating`/`Review` without review data and do not publish seeded sample contact details as real business data.

#### SEO-06 — Image delivery is not optimized
- **Severity:** High
- **Confidence:** High for source; measured CWV **needs-validation**
- **Evidence:** 28 images, 28 alts, but only 6 `loading="lazy"`, 0 width, 0 height, 0 `srcset`, 0 `fetchpriority`. Hero image at `public/homepage.html:180` has none. `next.config.mjs:8-14` configures remote patterns, but `dangerouslySetInnerHTML` at `src/app/page.tsx:28` bypasses `next/image`.
- **Impact:** LCP and CLS risk; unnecessary bandwidth; third-party image dependency.
- **Fix:** Add intrinsic dimensions, responsive `srcset`/`sizes`, lazy-load below-fold images, preload/fetchpriority the true LCP image, and use optimized first-party assets.

#### SEO-07 — Large local JPEGs and placeholder product imagery
- **Severity:** Medium-High
- **Confidence:** High
- **Evidence:** Referenced local images total ~3.47 MiB: one 770 KB about JPEG, five 650–770 KB 1024×1024 JPEGs. No AVIF/WebP variants. Product cards use Unsplash/Pexels URLs (`public/homepage.html:694-1053`); `PROJECT-STATUS.md:95` confirms placeholders.
- **Impact:** Mobile weight, no format negotiation, image/SKU mismatch undermines trust and Product schema validity.
- **Fix:** Convert to AVIF/WebP with responsive variants, remove unused `celestique_hero_hand_...jpg`, and replace placeholders with real SKU-matched photography before adding Product markup.

#### SEO-08 — Brand/heading/citability weakness
- **Severity:** Medium
- **Confidence:** High
- **Evidence:** Sole H1 is letter-spaced brand wordmark (`public/homepage.html:129-146`); decorative headings at `:157`, `:315-325`, `:385-423`, `:1144-1161`; “COLLECTION 2025” at `:157` is stale. Brand conflict: `MIKUCHARMS` (`src/app/layout.tsx:14`), `MIKU` (`index.html:6`, `scripts/seed.ts:339`), `Celestique` in alts and notes. Unsupported claims at `:331`, `:342`, `:346`, `:428`, `:631`.
- **Impact:** Weak topical clarity, entity disambiguation, E-E-A-T, and AI citation readiness.
- **Fix:** Reconcile brand identity, use one descriptive H1, demote decorative wordmarks, publish verifiable About/Contact/Materials/Shipping/Privacy/Terms pages with real data and dates.

#### SEO-09 — Forced dynamic homepage
- **Severity:** Medium
- **Confidence:** High
- **Evidence:** `src/app/page.tsx:6` sets `dynamic = "force-dynamic"`; file read and regex parsing happen per request at `:20-23`.
- **Impact:** No static prerender, unnecessary filesystem work, less predictable TTFB/cache behavior.
- **Fix:** Remove `force-dynamic` for the static homepage or precompute the injected body at build time.

#### SEO-10 — Two frontend surfaces and render-blocking fonts
- **Severity:** Medium
- **Confidence:** High for source; visual parity **needs-validation**
- **Evidence:** `public/homepage.html:13-17` loads Google Fonts and `css/styles.css`; `src/app/layout.tsx:7-11`, `:33-38` loads local Qilgabe plus Google Fonts; `src/app/globals.css:1-2` is the App Router source. `eslint.config.mjs:12` disables the custom-font warning.
- **Impact:** `/` and `/homepage.html` can render with different fonts/behavior; multi-family stylesheet is render-blocking.
- **Fix:** Serve one canonical frontend, self-host/subset fonts, remove duplicate CSS from the deployed path.

#### SEO-11 — Weak agent readiness
- **Severity:** Medium-High
- **Confidence:** High for source; WAF/header treatment **needs-validation**
- **Evidence:** Positive: SSR body, no source-level `noindex`/robots block. Negative: no llms.txt, canonical, sitemap, schema, catalog routes, or machine-actionable product links; controls are inert buttons.
- **Impact:** AI crawlers can read marketing copy but cannot navigate a catalog, resolve entities, or perform product tasks.
- **Fix:** Implement SEO-03/04/05 and add crawlable product links/endpoints.

**SEO positives:** SSR homepage body; `lang="en"`; viewport; title/description/OG basics; semantic landmarks; 28/28 images with non-empty alt text; no source-level crawler block; seeded catalog/SKU data provides a future schema source.

---

### 3.3 UI and accessibility

#### UI-01 — Light text fails contrast in hero, category header, product metadata, and footer
- **Severity:** High
- **Confidence:** High (calculated from declared colors)
- **Evidence:** Hero gradient `#D4C9BD → #C8BDB0 → #BCB0A3` with white text (`public/homepage.html:121-165`, `:193-215`) gives worst ~2.01:1. Scrolled navbar `#C8BDB0` with `#FAF8F5` text (`src/app/globals.css:67-69`, `public/homepage.html:27`, `:37-60`) is ~1.74:1. `OUR CATEGORIES` on `#CDC1B2` (`public/homepage.html:382-385`) is ~1.77:1. Footer uses the same light gradient (`public/homepage.html:1097-1188`). Product metadata `#857B6C`/`#8A8174` on light cards (`public/homepage.html:716`, `:724`, `:757`, `:764`, `:915`, `:922`) is ~3.5–3.9:1; old price `:722` is ~2.76:1.
- **Impact:** Fails WCAG text contrast for normal and large text in prominent areas.
- **Fix:** Darken surfaces to `#756A5D`–`#6F6356` for white text (~4.7–5.5:1), or use `#201E1C` text on existing sand surfaces (~7.8–10.2:1). Change small metadata to `#6B6256` and gold price to `#7A5B3B`.

#### UI-02 — Visible focus indicator explicitly removed
- **Severity:** High
- **Confidence:** High
- **Evidence:** `focus-visible:outline-hidden` at `public/homepage.html:27`, `:168`, `:355`; unconditional `outline-hidden` on select at `:678`. Compiled CSS sets `outline-style: none`; forced-color fallback is transparent.
- **Impact:** Keyboard users cannot see focus on primary controls.
- **Fix:** Remove those classes and add explicit high-contrast rings: dark surfaces `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF8F5]`; light surfaces `outline-[#201E1C]`.

#### UI-03 — Hover-only controls are focusable but invisible
- **Severity:** High
- **Confidence:** High
- **Evidence:** `View Specs` wrappers at `public/homepage.html:459`, `:503`, `:546`, `:589`; `Quick Dossier` wrappers at `:703`, `:744`, `:784`, `:824`, `:865`, `:902`, `:943`, `:980`, `:1020`, `:1060`. They use `opacity-0 group-hover:opacity-100`; no `focus-within` variant is generated.
- **Impact:** Keyboard focus lands on invisible controls.
- **Fix:** Add `focus-within:opacity-100 focus-within:translate-y-0` (plus `md:focus-within:opacity-100` where needed), or keep controls visible.

#### UI-04 — Menu declares `aria-modal="true"` without modal behavior
- **Severity:** High
- **Confidence:** High
- **Evidence:** `public/homepage.html:67` sets `role="dialog" aria-modal="true"`; `src/components/HomeAnimations.tsx:50-59` toggles only state/label/overflow/pointer events; `:112-119` handles Escape and focus return but has no focus trap or `inert`.
- **Impact:** Screen readers may treat background as unavailable while keyboard users can still Tab into header/main/footer.
- **Fix:** Set `inert` on `header#site-navbar`, `main`, and `footer#contact` while open, or remove `aria-modal="true"` and treat it as a disclosure.

#### UI-05 — 71 buttons are inert placeholders
- **Severity:** High
- **Confidence:** High
- **Evidence:** `public/homepage.html` contains 71 `<button>` elements, 0 forms, 0 inline handlers, 0 script tags. `src/components/HomeAnimations.tsx:116-119` and `src/app/layout.tsx:42-50` wire only menu/navbar behavior. Examples: search `:41`, wishlist `:47`, bag `:53`, account `:59`, quantity `:289`, `:291`, add-to-bag `:726` etc., filters `:638-670`, footer nav `:1172-1183`.
- **Impact:** Primary commerce actions do nothing; this is the largest functional gap in the UI.
- **Fix:** Implement state/actions, convert navigation intent to real links, or convert decorative placeholders to non-focusable elements.

#### UI-06 — Sort select has no label; menu label omits visible word
- **Severity:** Medium
- **Confidence:** High
- **Evidence:** `public/homepage.html:678-683` has `<select>` with no `id`, `name`, or `<label>`. `public/homepage.html:27` visible `MENU` is overridden by `aria-label="Open menu navigation"`; `src/components/HomeAnimations.tsx:53-56` updates to `Close menu navigation`/`CLOSE`.
- **Impact:** Unlabeled select for screen readers; speech-input users cannot target the menu by its visible label.
- **Fix:** Add `<label for="sort" class="sr-only">Sort products</label>` and `id`/`name`; use `aria-label="MENU, open navigation"` and `aria-label="CLOSE, close navigation"`.

#### UI-07 — Repeated product action names
- **Severity:** Medium
- **Confidence:** High
- **Evidence:** Ten identical `Add to bag` buttons (`public/homepage.html:726`, `:766`, `:806`, `:846`, `:887`, `:924`, `:965`, `:1002`, `:1042`, `:1082`), ten `Save to wishlist`, ten `Quick Dossier`.
- **Impact:** Screen-reader button lists provide no product context.
- **Fix:** Append product names, e.g. `aria-label="Add Celestial Radiance Solitaire Ring to bag"`.

#### UI-08 — No skip link; fixed header can cover anchors
- **Severity:** Medium
- **Confidence:** High
- **Evidence:** `src/app/layout.tsx:40-41` renders children directly; `public/homepage.html:23` is fixed; main begins at `:118`; menu links target fragments at `:78-102`; `src/app/globals.css` has no `scroll-padding-block-start`.
- **Impact:** Keyboard users tab through the header; anchor targets can be hidden behind it.
- **Fix:** Add a skip link as first body child, set `id="main"` on main, and add `html { scroll-padding-block-start: 6rem; }`.

#### UI-09 — Reduced motion honored in JS but not CSS
- **Severity:** Medium
- **Confidence:** High
- **Evidence:** `src/components/HomeAnimations.tsx:11`, `:131-133` skips GSAP animations; `src/app/layout.tsx:31` uses `scroll-smooth`; no `prefers-reduced-motion` block in `src/app/globals.css`; compiled CSS still has smooth scroll and hover transforms.
- **Impact:** Reduced-motion users still get smooth scrolling and hover motion.
- **Fix:** Add a global `@media (prefers-reduced-motion: reduce)` override for `scroll-behavior`, `animation-duration`, and `transition-duration`.

#### UI-10 — Product cards advertise clickability without being interactive
- **Severity:** Medium
- **Confidence:** High
- **Evidence:** `cursor-pointer` on plain `<div>` cards at `public/homepage.html:692`, `:734`, `:774`, `:814`, `:854`, `:895`, `:932`, `:973`, `:1010`, `:1050`; no card link/handler.
- **Impact:** Mouse affordance with no keyboard activation path.
- **Fix:** Convert product titles to real links with stretched-link coverage, or remove `cursor-pointer`.

#### UI-11 — Global `overflow-x: hidden` can mask reflow overflow
- **Severity:** Medium
- **Confidence:** Medium; browser reflow **needs-validation**
- **Evidence:** `src/app/globals.css:21-25`; `public/homepage.html:1144` uses `14.5vw` nowrap text; `:227` uses `w-[105%]` ticker.
- **Impact:** Content wider than viewport/200% zoom can be clipped instead of scrollable.
- **Fix:** Remove global rule; keep local `overflow-hidden` on decorative containers.

#### UI-12 — Continuous and paint-heavy animations lack offscreen pausing
- **Severity:** Medium
- **Confidence:** Medium; runtime profiling **needs-validation**
- **Evidence:** `src/components/HomeAnimations.tsx:206-219` infinite tweens; `:231-240` calls `getBoundingClientRect()` on every pointer move before GSAP writes; `transition-all` and backdrop/filter utilities are used.
- **Impact:** Scroll/pointer jank and unnecessary work offscreen.
- **Fix:** Pause tweens with `IntersectionObserver`, cache hero rect and update in `requestAnimationFrame`/resize, replace `transition-all` with specific properties.

#### UI-13 — Decorative headings clutter outline
- **Severity:** Low
- **Confidence:** High
- **Evidence:** Brand watermark H2s at `public/homepage.html:157`, `:315-325`, `:385-423`, `:1144-1161`; letter spans can be announced with pauses.
- **Impact:** Noisy heading list and fragmented announcements.
- **Fix:** Convert decorative wordmarks to `<div aria-hidden="true">` and add visually hidden real headings.

**UI positives:** `lang="en"`; no `user-scalable=no`; 25 unique IDs with no duplicates; header/nav/main/footer landmarks; one H1 and no skipped heading levels; all 28 images have alt text; menu exposes `aria-expanded`/`aria-controls`; Escape closes menu and restores focus; GSAP reduced-motion paths exist; social links have descriptive labels and `rel="noopener noreferrer"`.

**Shape convention:** All controls remain square except icon-only controls, which use the shared `IconButton` / `.icon-btn` treatment (44x44 with a circular focus ring). Most icon-only controls are circular; navbar header/menu icons are intentionally square and borderless via `icon-btn--bare`. Text buttons, quantity steppers, cards, tags, drawers, toasts, breadcrumbs, and plain-text arrow links stay square.

---

### 3.4 Code quality, architecture, and operations

#### CODE-01 — Stale and contradictory architecture documentation
- **Severity:** High
- **Confidence:** High
- **Evidence:** `README.md:3`, `:5-15` describe Phase 1 Supabase/Next; `PROJECT-STATUS.md:1-14`, `:17-30`, `:33-76`, `:100-102` describe Phase 4 WordPress/WooCommerce vanilla site; `wordpress-headless-plan.txt:15-20` describes a third direction.
- **Impact:** Contributors cannot identify the authoritative architecture.
- **Fix:** Choose one source of truth; archive obsolete strategy docs or rewrite them around the current Next/Supabase scaffold.

#### CODE-02 — README “copied verbatim” claim is false
- **Severity:** High
- **Confidence:** High
- **Evidence:** `README.md:7`; root `index.html` is 98,582 bytes vs `public/homepage.html` 134,101 bytes with different SHA256; `index.html:6` says `MIKU`, `public/homepage.html:6` says `MIKUCHARMS`; navbar classes differ at `:19-34`.
- **Impact:** False invariant causes edits to the wrong file and silent drift.
- **Fix:** Correct the claim, remove the unused root copy, or add a checked-in comparison test.

#### CODE-03 — Supabase backend scaffolded but not wired into UI
- **Severity:** High
- **Confidence:** High
- **Evidence:** `src/app/page.tsx:19-30` only reads static HTML; Supabase imports appear only in `src/lib/supabase/*` and `scripts/seed.ts`; 0 app/component imports of those clients; 10 hardcoded cards and 0 `products-grid` in `public/homepage.html`.
- **Impact:** Catalog, cart, orders, coupons, and admin code are dead in production paths; “storefront” claim is misleading.
- **Fix:** Decide explicitly: wire UI to server components/route handlers, or remove unused backend scaffold.

#### CODE-04 — Duplicate root HTML/CSS/assets
- **Severity:** Medium
- **Confidence:** High
- **Evidence:** Root `index.html`, `css/styles.css`, and `assets/images/` duplicate `public/` content. Six image pairs are byte-identical; CSS pair is byte-identical. `README.md:7` claims they are synchronized but they are not.
- **Impact:** ~4 MB duplicate binaries and drift risk.
- **Fix:** Keep one canonical source tree; remove unused deploy copies or document generation clearly.

#### CODE-05 — Generated CSS/build artifacts in working tree
- **Severity:** Medium
- **Confidence:** High
- **Evidence:** `public/css/styles.css:1` says Tailwind v4.1.14 while installed Tailwind is 4.3.5; `.next/` and `tsconfig.tsbuildinfo` are present; `.gitignore:2`, `:7` ignore them. `tsconfig.json:21` includes `.next/types/**/*.ts`.
- **Impact:** Stale generated CSS can be served directly; stale generated types can affect typechecking.
- **Fix:** Remove generated CSS from source; regenerate in build; clean `.next/`/tsbuildinfo before handoff; use `tsc --noEmit --incremental false` in CI.

#### CODE-06 — `.gitignore` does not cover all env variants
- **Severity:** Medium
- **Confidence:** High
- **Evidence:** `.gitignore:4-6` ignores only `.env`, `.env.local`, `.env*.local`.
- **Impact:** `.env.production`, `.env.test`, `.env.staging` can be committed.
- **Fix:** Use `.env*` plus `!.env.example`, and ignore `wordpress-headless-plan.txt` until secrets are removed.

#### CODE-07 — Environment validation gaps
- **Severity:** Medium
- **Confidence:** High
- **Evidence:** `src/lib/env.ts:4` requires `NEXT_PUBLIC_SITE_URL`, but grep found it only in `env.ts`; Stripe/Resend vars at `.env.example:11-15` have no source usage; `src/lib/supabase/admin.ts:5-9` lacks `server-only`.
- **Impact:** Unused required config can block startup; reserved vars create false assumptions; service-role boundary is weak.
- **Fix:** Remove unused required vars, add `server-only`, validate deployment-critical env at build/start, remove or implement placeholders.

#### CODE-08 — Seed script partial-failure and weak error handling
- **Severity:** Medium
- **Confidence:** High
- **Evidence:** `scripts/seed.ts:14-27` `unwrap()` keeps only `error.message`; `:66-72` checks update errors; `:364` deletes without result check; `:380-407` places sample orders; `:424-427` logs only message.
- **Impact:** Failed seed can leave partial data and poor diagnostics.
- **Fix:** Check every mutation result, preserve `code`/`details`/`hint`, wrap steps in transactional RPC where possible, never seed production.

#### CODE-09 — Hand-written database types can drift from SQL schema
- **Severity:** Medium
- **Confidence:** High
- **Evidence:** `src/types/database.ts:12-603` is manually maintained; no `gen:types` script; many `Relationships: []`; jsonb asserted as precise types without runtime validation.
- **Impact:** Type/schema mismatch and unvalidated jsonb at boundaries.
- **Fix:** Add a Supabase CLI type-generation script, commit generated output, validate jsonb with Zod.

#### CODE-10 — Static HTML injection undermines App Router benefits
- **Severity:** Medium
- **Confidence:** Medium-High
- **Evidence:** `src/app/page.tsx:6`, `:20-28` uses `force-dynamic`, per-request file read, regex body extraction, and `dangerouslySetInnerHTML`; `public/homepage.html` is also servable separately.
- **Impact:** No React escaping/static optimization and duplicate content.
- **Fix:** Migrate homepage to React/MDX, or precompute body at build time, sanitize HTML, add file-read error handling, remove public duplicate route.

#### CODE-11 — GSAP layer tightly coupled to raw HTML IDs
- **Severity:** Medium
- **Confidence:** High
- **Evidence:** `src/components/HomeAnimations.tsx:8-22` queries many IDs in `public/homepage.html`; `:64-75` focuses before revealing; `:112-119` handles Escape but not Tab trapping.
- **Impact:** Markup changes silently break animations/menu behavior.
- **Fix:** Move menu state into React with refs/data attributes, add focus trap, focus after reveal, add interaction tests.

#### CODE-12 — Google Fonts loaded manually despite `next/font`
- **Severity:** Low
- **Confidence:** High
- **Evidence:** `src/app/layout.tsx:7-11` uses `next/font/local`; `:33-38` adds Google Fonts links; `eslint.config.mjs:12` disables the warning.
- **Impact:** Extra render-blocking requests and privacy/performance tradeoff.
- **Fix:** Use `next/font/google` or self-host fonts, then remove suppression.

#### CODE-13 — Unused dependencies and utilities
- **Severity:** Low
- **Confidence:** High
- **Evidence:** `package.json:17`, `:21`, `:22`, `:26` list `@hookform/resolvers`, `iconoir-react`, `lucide-react`, `react-hook-form` with no imports; `src/lib/utils.ts:1-30` helpers are defined but unused.
- **Impact:** Larger install surface and misleading manifest.
- **Fix:** Remove unused packages/files or implement intended usage.

#### CODE-14 — No project tests or CI configuration
- **Severity:** Low
- **Confidence:** High
- **Evidence:** No `test` script in `package.json:6-15`; no `*.test.*`/`*.spec.*` outside `node_modules`; no `.github/` config.
- **Impact:** No regression protection for schema/HTML coupling, env parsing, or seed logic.
- **Fix:** Add lint/typecheck CI and focused tests for env parsing, seed helpers, and DOM IDs consumed by animations.

#### CODE-15 — Extraneous installed packages
- **Severity:** Low
- **Confidence:** Medium
- **Evidence:** `npm ls --depth=0` reports `@emnapi/runtime@1.11.3` and `@img/sharp-wasm32@0.35.5` extraneous.
- **Impact:** Clean installs may behave differently.
- **Fix:** Run `npm ci`, then re-check `npm ls --depth=0`; determine whether these are expected optional platform packages.

#### CODE-16 — TypeScript strictness is partial
- **Severity:** Low
- **Confidence:** Medium
- **Evidence:** `tsconfig.json:7` has `strict: true` but not `noUncheckedIndexedAccess` or `exactOptionalPropertyTypes`.
- **Impact:** Common undefined/optional-property bugs are not caught.
- **Fix:** Enable stricter flags incrementally.

**Code-quality positives:** strict TypeScript; ESLint flat config with Next core-web-vitals; pinned npm package manager and lockfile; Zod env schemas; typed Supabase clients and RPC signatures; transactional order logic; reduced-motion handling with cleanup; Tailwind v4 via PostCSS; seed script exits non-zero on top-level failure.

---

## 4. Needs-validation register

The following cannot be resolved from local source and must be checked in staging/production before final sign-off:

- Live public URL, protocol/host, redirects, trailing-slash behavior, status codes for `/` and `/homepage.html`.
- Deployed HTTP/security headers, CDN-injected robots/sitemap/favicon, caching, and WAF treatment of AI agents.
- Whether WooCommerce keys are live/rotated and whether the WordPress endpoint is reachable.
- Supabase project API settings and actual PostgREST function exposure.
- Rate limits/WAF on `place_order` and `get_order_by_number`.
- Guest `session_id` storage, expiry, and transport.
- Whether live/profile rows are missing from `public.profiles`.
- Rendered DOM/CSS parity between `/` and `/homepage.html`, including Qilgabe font and menu behavior.
- Field Core Web Vitals (LCP, INP, CLS), TTFB, Lighthouse/CrUX history.
- GSC indexation, duplicate-URL handling, queries, impressions, CTR.
- Actual served image bytes/formats/cache headers and availability of Unsplash/Pexels images.
- Real business address, phone, social profiles, legal pages, reviews, and off-site brand mentions.
- Backlink profile, domain authority, and AI citation visibility.
- Stock model semantics: whether `products.stock` aggregates variant stock, since order placement decrements both.

---

## 5. Prioritized remediation roadmap

### Phase 0 — Immediate (before any deployment)
1. Rotate/revoke WooCommerce keys; remove values from `wordpress-headless-plan.txt`; scrub backups/history. **(SEC-01)**
2. Remove anonymous email-based `get_order_by_number`; revoke `anon`; require auth or high-entropy tokens. **(SEC-02)**
3. Make profile role guard cover `INSERT` and tighten self-insert policy. **(SEC-03)**
4. Enforce `store_settings` payment flags in `place_order`; remove Stripe until implemented. **(SEC-05)**
5. Replace raw guest `session_id` authorization with signed/expiring server-issued cookies and a server checkout route. **(SEC-04)**
6. Add `server-only` guards and ignore all `.env*` variants. **(SEC-06, SEC-14, CODE-06)**

### Phase 1 — Week 1
1. Decide architecture: wire Supabase into UI or remove scaffold; update docs to one source of truth. **(CODE-01, CODE-03)**
2. Add canonical metadata, `robots.txt`, sitemap, favicon, and remove `/homepage.html` duplicate. **(SEO-01, SEO-02, SEO-03)**
3. Restore visible focus rings; fix contrast; reveal hover-only controls on focus. **(UI-01, UI-02, UI-03)**
4. Implement focus trap/`inert` for the menu or remove `aria-modal`. **(UI-04)**
5. Implement, link, or de-focus the 71 inert buttons. **(UI-05)**
6. Add real product/category routes and structured data foundation. **(SEO-04, SEO-05)**

### Phase 2 — Weeks 2–4
1. Optimize images: dimensions, `srcset`, lazy loading, fetch priority, AVIF/WebP, real product photography. **(SEO-06, SEO-07)**
2. Add skip link, labeled sort, product-specific action names, reduced-motion CSS. **(UI-06–UI-09)**
3. Normalize brand identity, headings, E-E-A-T pages, and stale “2025” copy. **(SEO-08)**
4. Harden SQL validation, helper function grants, cart merge bounds, audit event accuracy. **(SEC-08–SEC-11)**
5. Generate Supabase types; check seed mutation results; pin Supabase CLI. **(CODE-08, CODE-09, SEC-13)**

### Phase 3 — Ongoing
1. Add CI for lint/typecheck/build and tests for env, seed, and DOM IDs. **(CODE-14)**
2. Add security header config, secret scanning, and dependency audits.
3. Instrument analytics and monitor CWV/indexation after deployment.
4. Run a live SEO/GEO and accessibility audit with browser/JAX/axe evidence once a URL exists.

---

## 6. Appendix — files reviewed

Key files inspected:

- `package.json`, `package-lock.json`, `tsconfig.json`, `eslint.config.mjs`, `postcss.config.mjs`, `next.config.mjs`, `.gitignore`, `.env.example`
- `README.md`, `PROJECT-STATUS.md`, `wordpress-headless-plan.txt` (secrets redacted)
- `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`
- `src/components/HomeAnimations.tsx`
- `src/lib/env.ts`, `src/lib/utils.ts`, `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/admin.ts`
- `src/types/database.ts`, `src/types/store.ts`
- `scripts/seed.ts`
- `supabase/migrations/20261126000000_core_schema.sql`
- `supabase/migrations/20261126000100_rls.sql`
- `supabase/migrations/20261126000200_functions.sql`
- `public/homepage.html`, `public/css/styles.css`, `index.html`, `css/styles.css`
- `assets/images/*`, `public/assets/images/*`

No source files were modified by this audit. The production build regenerated `.next/` only.
