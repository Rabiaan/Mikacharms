# MIKUCHARMS - Headless Store Project

## Current Status: Phase 4 - Connecting Frontend to Backend

---

## What This Project Is

A luxury jewelry e-commerce store with:
- **Frontend**: Vanilla HTML/CSS site (this folder: `vanilla-site/`)
- **Backend**: WordPress + WooCommerce at `http://localhost/mikucharms/`
- **API**: GraphQL via WPGraphQL + WooGraphQL plugins
- **Checkout**: Redirect to WordPress checkout page

---

## What's Been Done (Phases 1-3)

1. WordPress installed locally at `http://localhost/mikucharms/`
2. WooCommerce set up with store details, currency, tax, shipping
3. Products created in WooCommerce (categories: Rings, Earrings, Necklaces, Bracelets)
4. WooCommerce REST API keys generated (stored in `wordpress-headless-plan.txt`)
5. Plugins installed:
   - WooCommerce
   - WooCommerce Stripe Gateway
   - WPGraphQL
   - WPGraphQL for WooCommerce (WooGraphQL)
   - JWT Authentication for WP-API
   - Wordfence

---

## What Needs To Be Done (Phase 4)

### Step 1: Enable CORS on WordPress
- Add CORS headers to `functions.php` so the frontend can call the GraphQL API
- The frontend runs on a different origin than `http://localhost/mikucharms/`

### Step 2: Verify GraphQL Works
- Open `http://localhost/mikucharms/graphql` - should show GraphiQL IDE
- Test query: `{ products { nodes { name, price } } }`

### Step 3: Create JavaScript Files
```
vanilla-site/js/
├── config.js       - WordPress URL constants
├── api.js          - GraphQL client (fetch products, categories)
├── products.js     - Render product cards into the grid
├── cart.js         - Add-to-cart via WooCommerce Store API
└── app.js          - Initialize everything, wire category filters
```

### Step 4: Update index.html
- Replace 10 hardcoded product cards with dynamic `<div id="products-grid">`
- Add `<script>` tags for JS files
- Make category filter buttons functional

### Step 5: Category Filtering
- Filter buttons (ALL CREATIONS, RINGS, EARRINGS, NECKLACES, BRACELETS)
- Filter by GraphQL category slug

### Step 6: Checkout
- "Add to Bag" uses Store API: `POST /wp-json/wc/store/v1/cart/add-item`
- "Proceed to Checkout" redirects to `http://localhost/mikucharms/checkout/`

---

## File Overview

| File | Purpose |
|------|---------|
| `index.html` | Main HTML - hero, about, products, footer |
| `css/styles.css` | Tailwind CSS compiled styles |
| `assets/images/` | Hero and category images (stone pedestals) |
| `wordpress-headless-plan.txt` | Full setup plan + API keys |
| `PROJECT-STATUS.md` | This file - project tracking |

---

## Key URLs

- WordPress Admin: `http://localhost/mikucharms/wp-admin/`
- GraphQL Endpoint: `http://localhost/mikucharms/graphql`
- REST API: `http://localhost/mikucharms/wp-json/wc/v3/`
- Store API (cart): `http://localhost/mikucharms/wp-json/wc/store/v1/`
- Checkout Page: `http://localhost/mikucharms/checkout/`

---

## Design Notes

- Brand name: **MIKUCHARMS**
- Color palette: Warm stone tones (#C8BDB0, #F7F5F0, #201E1C, #FAF8F5)
- Typography: Bodoni Moda, Cinzel, Cormorant Garamond (serif), Plus Jakarta Sans (sans)
- Product images in the existing HTML use Unsplash placeholders - will be replaced by WooCommerce product images
- The hero section, about section, and "OUR PRODUCTS" quadrant section use local images from `assets/images/`

---

## Next Action

User is moving `vanilla-site` folder into the WordPress directory so the assistant can explore the WordPress theme structure and write the CORS + GraphQL integration code.
