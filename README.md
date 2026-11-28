# ShopSphere

A complete, demo e-commerce application: an editorial storefront, authenticated
customer accounts, a stock-aware cart and wishlist, a clearly-labelled demo
checkout, order history, and a role-protected admin dashboard.

**This is a portfolio demo store.** All products are sample data, product
imagery consists of locally stored, licensed photographs, and **no real
payments are collected or processed**. Checkout creates a local order record
only.

---

## Screenshots

Genuine screenshots captured from the running application by the Playwright
suite (`npm run test:e2e`). They are stored in [`screenshots/`](screenshots/).

| File | Viewport | What it shows |
|------|----------|---------------|
| [`01-homepage.png`](screenshots/01-homepage.png) | 1440×900 (full page) | Hero, categories, featured products, new arrivals |
| [`02-product-listing.png`](screenshots/02-product-listing.png) | 1440×900 (full page) | Catalog with filters and sorting |
| [`03-product-details.png`](screenshots/03-product-details.png) | 1440×900 (full page) | Product detail, stock indicator, quantity picker |
| [`04-shopping-cart.png`](screenshots/04-shopping-cart.png) | 1440×900 (full page) | Cart lines, quantity steppers, order summary |
| [`05-checkout.png`](screenshots/05-checkout.png) | 1440×900 (full page) | Demo checkout with the no-payment notice |
| [`06-order-history.png`](screenshots/06-order-history.png) | 1440×900 | Customer order history |
| [`07-admin-dashboard.png`](screenshots/07-admin-dashboard.png) | 1440×900 | Admin statistics, status overview, recent orders |
| [`08-admin-orders.png`](screenshots/08-admin-orders.png) | 1440×900 | Admin order management |
| [`09-mobile-homepage.png`](screenshots/09-mobile-homepage.png) | 375×812 (full page) | Responsive mobile storefront |
| [`10-profile.png`](screenshots/10-profile.png) | 1440×900 | Customer profile and saved addresses |
| [`11-wishlist.png`](screenshots/11-wishlist.png) | 1440×900 | Wishlist with saved product |
| [`12-admin-products.png`](screenshots/12-admin-products.png) | 1440×900 | Admin product management table |
| [`13-mobile-catalog.png`](screenshots/13-mobile-catalog.png) | 375×812 (full page) | Mobile catalog, filters and product cards |
| [`14-tablet-catalog.png`](screenshots/14-tablet-catalog.png) | 768×1024 (full page) | Tablet catalog layout |

The chosen design system is recorded in
[`design-system/shopsphere/MASTER.md`](design-system/shopsphere/MASTER.md)
(warm-stone palette, gold accent, Cormorant Garamond + Montserrat, SVG icons,
visible focus rings, reduced-motion support). The master file was corrected to
match the shipped identity; no visual redesign was performed.

---

## Product imagery & licensing

All 17 catalogue products use **real product photographs**, stored locally in
[`client/public/products/`](client/public/products/) as optimised WebP files
(an 800px main image and a 400px `srcSet` companion). No image is hotlinked.

The photos were downloaded from Unsplash under the
[Unsplash License](https://unsplash.com/license) (free for commercial and
non-commercial use; no attribution required, credited here anyway). Only images
on `images.unsplash.com` from the standard licence were selected — Unsplash+
premium images and photos with visible third-party branding were deliberately
excluded. Each image was visually checked against its product name and
category, centre-cropped to a consistent 1:1 square, and labelled with a
descriptive `alt` value. Per-image photographer, Unsplash ID, source link and
licence are recorded in [`client/public/products/CREDITS.json`](client/public/products/CREDITS.json).

A final individual review replaced three assets: the sneaker photo was changed
to a clear studio-style athletic shoe, a jacket photo with a visible real-brand
collar label was replaced, and an image with a rendered/illustrated appearance
was swapped for a genuine candle photograph. A daypack with a visible real-brand
logo was also replaced. No catalogue product uses an illustration, 3D render,
AI-generated image or branded product photo.

The single `placeholder.svg` remains only as the neutral fallback for admin
product creation; it is not used by any catalogue product.

---

## Features

### Storefront
- Editorial homepage: hero, category strip, featured products, new arrivals,
  value propositions, and a complete footer.
- Product listing with search, category filter, price range, sorting, and
  pagination; stock badges (in stock / low stock / out of stock).
- Product detail page with gallery image, description, category, price,
  availability, quantity picker, add-to-cart and wishlist actions.
- Responsive header with inline search, cart/wishlist badges, and a mobile
  navigation drawer. Every visible control works.

### Accounts
- Registration, login, logout, profile name update, and session restore.
- bcrypt password hashing; JWT bearer tokens; protected customer and admin
  routes on both client and server.
- Saved shipping addresses per user (CRUD, ownership-checked, one default),
  usable during checkout.

### Cart & wishlist
- Guest cart in `localStorage`; signed-in cart mirrored by the server.
- Guest lines are merged into the server cart on sign-in; the local cart is
  cleared on sign-out so it cannot leak into the next account.
- Quantity updates validate live stock; over-stock requests are rejected with
  a clear 409 message. Wishlist persists for authenticated users.

### Demo checkout & orders
- Customer information and shipping address form (or one saved address).
- Order summary with subtotal, flat $5.99 shipping (free over $50), and total.
- Order creation is a **single SQLite transaction**: re-validate stock, insert
  the order and snapshot line items, decrement stock, clear the cart.
- Order confirmation, order history, and detailed order views with ownership
  checks (admins may view any order).
- The checkout UI states repeatedly that no card details are requested and no
  payment is processed.

### Admin dashboard
- Statistics: revenue (cancelled orders excluded), orders, units, customers,
  order-status breakdown, low stock, best sellers, recent orders.
- Product CRUD, category CRUD, inventory editing, and order status management.
- **All admin endpoints enforce the admin role server-side**, independently of
  the frontend route guards.

---

## Technology stack

| Layer | Choices |
|-------|---------|
| Frontend | React 19, TypeScript, Vite 8, React Router 7, Context API, Vitest 5, React Testing Library, Playwright, axe-core |
| Backend | Node.js, Express 5, SQLite via better-sqlite3, JWT (jsonwebtoken), bcryptjs |
| Security | Helmet, CORS allowlist, express rate limiter, parameterized SQL, reusable validation functions, environment config |
| Styling | Hand-written modern CSS with design tokens; no UI framework or icon dependency |

No major technology choice was changed from the requested stack.

---

## Architecture

```
shopsphere/
├── client/                 React + TypeScript storefront
│   ├── e2e/                Playwright journeys + isolated DB setup
│   ├── public/products/    Local WebP product photos + CREDITS.json
│   ├── src/
│   │   ├── components/     Reusable UI (cards, header, dialogs, forms)
│   │   ├── context/        Auth, cart, wishlist, toasts
│   │   ├── pages/          Storefront pages + pages/admin/
│   │   ├── styles/          tokens, base, layout, components, pages
│   │   ├── test/            fixtures + fetch mocking
│   │   ├── utils/           typed API client, money/date formatting, pricing
│   │   └── types.ts         Shared domain types
│   └── playwright.config.ts
├── server/                 Express + SQLite API
│   ├── src/
│   │   ├── routes/         auth, products, categories, cart, wishlist,
│   │   │                   addresses, orders, admin
│   │   ├── middleware/     auth/RBAC, errors, rate limit
│   │   ├── utils/validate.js
│   │   ├── db.js            connections, idempotent migrations
│   │   ├── schema.sql       normalized schema + indexes
│   │   ├── seed.js          sample catalog seeder
│   │   └── create-admin.js  safe dev-only admin bootstrap
│   └── tests/              Jest + supertest integration tests
├── design-system/          Persisted ui-ux-pro-max design system
├── screenshots/            Genuine E2E screenshots
└── README.md
```

The API is a REST JSON API. The Vite dev server proxies `/api` to Express so
the browser only talks to one origin. Errors are normalized by central
middleware; the client wraps `fetch` in one typed API module.

### Database design

SQLite file (default `server/shopsphere.db`), integer cents for money,
`PRAGMA foreign_keys = ON` per connection, prepared statements everywhere.

| Table | Purpose | Key constraints |
|-------|---------|-----------------|
| `users` | customers & admins | unique email; bcrypt hash; `role IN (customer, admin)` |
| `categories` | catalog groups | unique name & slug |
| `products` | sample catalog | unique slug; positive price; stock ≥ 0; category FK; created/updated timestamps |
| `cart_items` | server cart | `(user_id, product_id)` unique; quantity > 0; cascades |
| `wishlist_items` | saved products | `(user_id, product_id)` primary key; cascades |
| `addresses` | saved shipping addresses | owned by user; one default; cascades |
| `orders` | order header + shipping snapshot | user FK; status CHECK; non-negative totals |
| `order_items` | purchased line snapshots | order FK; product FK `ON DELETE SET NULL`; quantity > 0 |

Order shipping details are deliberately copied onto `orders` so editing a
saved address never rewrites history. Indexes cover product filters, cart,
wishlist, orders by user/status, order items, and addresses. Additive
migrations in `db.js` add columns to databases created by earlier versions.

---

## Installation

Requires Node.js 20.19+ (Node 22+ recommended) and npm.

```bash
cd shopsphere

# Backend
cd server
npm install
cp .env.example .env          # then set a strong JWT_SECRET
npm run seed                  # sample categories/products + local demo user
npm start                     # http://localhost:5001/api/health

# Frontend (second terminal)
cd client
npm install
npm run dev                   # http://localhost:5174
```

The schema is created automatically at startup; `npm run seed` is idempotent.
Databases (`*.db`) and `.env` files are gitignored.

### Environment variables

See [`server/.env.example`](server/.env.example). Important values:

| Variable | Default | Notes |
|----------|---------|-------|
| `PORT` | `5001` | Express port |
| `DB_PATH` | `./shopsphere.db` | Use a different file for tests/E2E |
| `NODE_ENV` | `development` | `production` refuses weak/missing `JWT_SECRET` |
| `JWT_SECRET` | dev-only fallback | **Required in production, ≥ 32 random characters** |
| `JWT_EXPIRES_IN` | `1d` | Token lifetime |
| `CLIENT_ORIGINS` | `http://localhost:5174,http://localhost:4173` | CORS allowlist |
| `RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW_MS` | `10` / `900000` | Auth limiter tuning |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | — | Used only by `npm run seed:admin` |
| `DEMO_PASSWORD` / `SEED_DEMO_USER` | — | Demo-user override; demo seeding is off in production unless `SEED_DEMO_USER=1` |

### Demo accounts (local development only)

| Role | Email | Password | How it is created |
|------|-------|----------|-------------------|
| Customer | `demo@shopsphere.dev` | `demo123` | `npm run seed` (skipped when `NODE_ENV=production`) |
| Admin | `admin@shopsphere.dev` | `admin123` | See command below |

```bash
cd server
ADMIN_EMAIL=admin@shopsphere.dev ADMIN_PASSWORD=admin123 npm run seed:admin
```

The admin script accepts credentials **only from environment variables**; it
never hardcodes a password and refuses to guess one in production. Change or
remove these accounts before any non-local use.

---

## Development commands

```bash
# From server/
npm start                 # API
npm run dev               # same, for development
npm run seed              # idempotent sample catalog + local demo user
npm run seed:admin        # create/update an admin from env vars
npm test                  # Jest integration tests (isolated test DB)

# From client/
npm run dev               # Vite storefront on :5174
npm run build             # tsc -b + production bundle in dist/
npm run preview           # serve the production bundle
npm run lint              # oxlint
npm test                  # Vitest component/unit tests
npm run test:e2e          # reset E2E DB, start both servers, Playwright, screenshots
```

Test isolation: backend Jest uses `shopsphere_test.db`; Playwright uses
`shopsphere_e2e.db` with its own seeded admin. Neither suite touches the
development database or its accounts.

---

## API endpoints

Base URL: `http://localhost:5001/api` (via Vite proxy: `/api`).
`🔒` requires `Authorization: Bearer <token>`; `👑` additionally requires an
admin role.

| Method | Path | Access | Description |
|--------|------|--------|-------------|
| GET | `/health` | public | Health probe |
| POST | `/auth/register` | public | Create account → `{ token, user }` |
| POST | `/auth/login` | public | Sign in → `{ token, user }` |
| GET | `/auth/me` | 🔒 | Current user |
| PUT | `/auth/me` | 🔒 | Update display name |
| GET | `/products` | public | `q`, `category`, `minPrice`, `maxPrice`, `sort`, `page`, `limit`, `featured` |
| GET | `/products/:slug` | public | Product detail |
| POST | `/products` | 👑 | Create product |
| PUT | `/products/:id` | 👑 | Update product |
| DELETE | `/products/:id` | 👑 | Delete product (history preserved) |
| GET | `/categories` | public | Categories with product counts |
| POST | `/categories` | 👑 | Create category |
| PUT | `/categories/:id` | 👑 | Update category |
| DELETE | `/categories/:id` | 👑 | Delete (blocked while in use) |
| GET | `/cart` | 🔒 | Current user's cart |
| POST | `/cart` | 🔒 | Add `{ product_id, quantity }` |
| PUT | `/cart/:productId` | 🔒 | Set absolute quantity |
| DELETE | `/cart/:productId` | 🔒 | Remove one line |
| DELETE | `/cart` | 🔒 | Clear cart |
| GET | `/wishlist` | 🔒 | Saved products |
| POST | `/wishlist` | 🔒 | Add `{ product_id }` |
| DELETE | `/wishlist/:productId` | 🔒 | Remove product |
| GET | `/addresses` | 🔒 | Saved addresses |
| POST | `/addresses` | 🔒 | Create address |
| PUT | `/addresses/:id` | 🔒 | Update / set default |
| DELETE | `/addresses/:id` | 🔒 | Delete address |
| POST | `/orders` | 🔒 | Demo checkout: `{ shipping, address_id? }` → `{ order }` |
| GET | `/orders` | 🔒 | Current user's orders |
| GET | `/orders/:id` | 🔒 | Own order (admin: any order) |
| GET | `/admin/stats` | 👑 | Dashboard statistics |
| GET | `/admin/orders` | 👑 | All orders (optional `?status=`) |
| PATCH | `/admin/orders/:id` | 👑 | Update order status |

All writes validate input, use parameterized queries, and return generic error
messages (`{ "message": "..." }`).

---

## Accessibility

Automated `axe-core` audits (`e2e/accessibility.spec.ts`) run against twelve
pages on both desktop and mobile viewports with WCAG 2.0/2.1 A and AA tags;
all 24 checks pass with zero violations. The suite previously caught contrast
issues in the footer, active navigation, demo credentials, table headers and
admin subtitles — all corrected without changing the visual identity.

Also verified: visible `:focus-visible` rings, keyboard navigation into the
mobile drawer and out again on route changes, descriptive `alt` text on every
catalogue image, form labels (including visually hidden ones), `aria-live`
feedback, `prefers-reduced-motion` support, and 44×44px touch targets for icon
buttons, steppers, pagination, search, wishlist and toast controls.

## Security notes

- Passwords are bcrypt-hashed; hashes are never serialized.
- JWT secret is environment-driven; production fails fast on a missing or
  weak secret, and the dev fallback is disallowed there.
- RBAC is enforced on every admin route in the API, not just in the UI.
- Ownership checks scope cart, wishlist, addresses, and orders to the caller.
- Saved addresses are expanded server-side from rows the caller owns (no mass
  assignment of shipping fields or roles).
- Helmet headers, CORS allowlist, JSON size limit, and a per-IP/per-endpoint
  auth rate limiter are enabled.
- The checkout accepts no card data and stores no payment details. Database
  files and `.env` are gitignored.

## Known limitations

- **Demo only:** no real payments, fulfilment, emails, or shipping carrier
  integration. Cancelled orders are not restocked (no fulfilment workflow).
- JWTs are stored in `localStorage` and cannot be revoked server-side before
  expiry; a production deployment should use httpOnly cookies/refresh tokens.
- The auth rate limiter is in-memory per process (not distributed).
- Admin order status transitions are not restricted to a state machine.
- Stock is validated transactionally, but there is no reservation/TTL for
  items left in a cart.
- Google Fonts are loaded from the CDN; the CSS includes local font fallbacks.

## Verification status

| Check | Result |
|-------|--------|
| Backend Jest | 87 tests passed (8 suites) |
| Frontend Vitest | 77 tests passed (11 files) |
| Playwright E2E | 34 passed (10 journeys + 24 axe audits); 10 project-specific skips |
| `npm run lint` | exit 0; 20 advisory React Fast Refresh / effect-sync warnings |
| `npm run build` | TypeScript + Vite production build succeeded |

---

Built as the second major portfolio project, alongside TaskFlow.

## License

No `LICENSE` file is included. Contact the repository owner for reuse terms.
