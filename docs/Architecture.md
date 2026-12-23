# Architecture

**Part of:** [[Index]] · **See also:** [[Skills-and-TechStack]], [[Flows-and-Workflows]], [[API-Routes-and-Models]]

---

## System Overview

China Unique Store is a **monolithic Next.js 16 App Router** application — one codebase serves the store frontend, admin panel, and all API endpoints. There is no separate backend server, no microservices.

```
┌─────────────────────────────────────────────────────┐
│                  Next.js 16 App                      │
│                                                     │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐ │
│  │  Store UI   │  │ Admin Panel │  │  API Routes │ │
│  │ (RSC+Client)│  │ (RSC+Client)│  │(Route Hdlrs)│ │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘ │
│         │                │                │         │
│         └────────────────┴────────────────┘         │
│                          │                          │
│              ┌───────────▼───────────┐              │
│              │     src/features/     │              │
│              │ <domain>-queries.js   │              │
│              │   (reads)             │              │
│              │ <domain>-actions.js   │              │
│              │   (writes)            │              │
│              └───────────┬───────────┘              │
└──────────────────────────┼──────────────────────────┘
                           │
           ┌───────────────▼───────────────┐
           │         MongoDB Atlas          │
           │    (via mongoose + cached      │
           │     global connection)         │
           └───────────────────────────────┘
```

---

## Folder Structure

```
src/
├── app/                          # Next.js App Router: routes only, no business logic
│   ├── layout.js                 # Root layout: font, AuthProvider, Toaster, meta defaults
│   ├── globals.css, theme.css    # Design tokens, Tailwind base, animations
│   ├── error.jsx, global-error.js, not-found.jsx
│   │
│   ├── (store)/                  # Route group: store-facing pages
│   │   ├── layout.js             # CartProvider → WishlistProvider → StoreShell
│   │   ├── page.js               # / — Home page
│   │   ├── (shop)/
│   │   │   ├── products/(catalog)/   # /products (catalog)
│   │   │   ├── products/[id]/        # /products/[slug] (product detail)
│   │   │   └── search/               # /search
│   │   ├── (content)/
│   │   │   ├── cart/, categories/, wishlist/, settings/
│   │   │   ├── orders/(list)/    # /orders (my orders)
│   │   │   ├── orders/[id]/      # /orders/[orderId]
│   │   │   ├── [slug]/           # Dynamic custom pages and URL redirects
│   │   │   ├── about-us/, contact-us/, faq/
│   │   │   ├── privacy-policy/, refund-policy/, shipping-policy/, terms-of-service/
│   │   │   └── contact/, faqs/, privacy/, terms/   # Redirects to the pages above
│   │   └── (checkout-shell)/
│   │       └── checkout/         # /checkout
│   │
│   ├── auth/signin/              # /auth/signin
│   ├── (admin-login)/admin/login/ # /admin/login (outside the admin frame)
│   │
│   ├── admin/                    # Admin panel
│   │   ├── layout.js             # Suspense + AdminShell
│   │   ├── page.js               # /admin — Dashboard with KPI cards + chart
│   │   ├── products/, categories/, vendors/, reviews/, restock-requests/
│   │   ├── orders/, abandoned-carts/, invoices/, payments/
│   │   ├── users/, manual-customers/, feedback/, newsletter/, notifications/
│   │   ├── marketing/            # campaigns, coupons, featured, limited-offers, social
│   │   ├── home-page/, cover-photos/, custom-pages/, website/, store-setup/
│   │   ├── settings/, shipping/, roles/access/
│   │   └── live-traffic/, top-performing-products/
│   │
│   ├── api/                      # Route Handlers, mostly reads
│   │   └── ...                   # Full list: [[API-Routes-and-Models]]
│   │
│   ├── facebook-feed.xml/        # Facebook product catalog XML feed
│   ├── robots.js, sitemap.js
│   ├── icon.js                   # Favicon
│   └── opengraph-image.png       # Static OG image
│
├── features/                     # One folder per domain, see below
│   ├── analytics/                # Pixels, Meta/TikTok CAPI, live traffic
│   ├── cart/                     # Cart state, drawer, abandoned carts
│   ├── category/
│   ├── checkout/                 # Checkout page components
│   ├── coupon/
│   ├── dashboard/                # Admin dashboard widgets
│   ├── feedback/
│   ├── home/                     # Homepage sections, builder, cover photos
│   ├── invoice/                  # Invoices, payments, manual customers
│   ├── newsletter/               # Footer sign-up form, subscriber list
│   ├── notification/
│   ├── order/                    # Orders, stock, pricing, courier, emails
│   ├── product/                  # Catalog, product page, wishlist, feeds, SEO
│   ├── review/
│   ├── settings/                 # Store settings, custom pages, FAQ
│   ├── user/                     # Auth, guards, permissions, staff, profile
│   └── vendor/
│
├── components/                   # Shared React components
│   ├── ui/                       # shadcn/ui primitives
│   ├── admin/                    # Admin frame, shared skeletons and states
│   ├── animations/
│   ├── icons/                    # Custom SVG icon components
│   └── StoreShell.jsx, LayoutWrapper.jsx, Navbar.jsx, ...
│
├── hooks/                        # Shared React hooks (useAutoplayInView, useIntentPrefetch, ...)
│
├── lib/                          # Shared utilities, not tied to one domain
│   ├── mongooseConnect.js        # DB connection singleton
│   ├── measureDataAccess.js      # Logs slow queries
│   ├── validation.js             # Zod schemas
│   ├── rateLimit.js              # In-memory rate limiter
│   ├── email.js                  # Resend client
│   ├── cloudinaryImage.js        # URL optimization transforms
│   ├── cloudinaryUpload.js       # Signed upload flow
│   ├── cloudinaryFolders.js      # Who may upload to which folder
│   ├── imagePlaceholders.js      # Blur placeholder generator
│   ├── richText.js               # HTML sanitizer wrapper
│   ├── siteUrl.js, siteSeo.js
│   ├── whatsapp.js               # WhatsApp URL builder
│   ├── cities.js                 # Pakistani cities list
│   └── ...
│
├── models/                       # Mongoose schemas (21 models)
│   ├── Product.js, Category.js, Vendor.js, StockRequest.js
│   ├── Order.js, OrderLog.js, Coupon.js, AbandonedCart.js
│   ├── Invoice.js, Payment.js, ManualCustomer.js, Counter.js
│   ├── User.js, Review.js, Feedback.js, NewsletterSubscriber.js
│   ├── Notification.js, DailyTraffic.js
│   └── Settings.js, HomePage.js, CoverPhoto.js   # Singleton pattern
│
└── proxy.js                      # Admin protection, rate limits, 404 for unknown store URLs
```

**Inside a feature** (files exist only where needed):

```
src/features/<domain>/
├── <domain>-queries.js       # Reads (server-only)
├── <domain>-actions.js       # Writes ('use server')
├── <domain>-cache.js         # Cache tags used by both
├── <domain>-*.js             # Domain helpers, e.g. order-status.js
├── components/               # Feature components, admin ones in components/admin/
├── hooks/
└── providers/                # React Context providers
```

---

## Architectural Patterns

### Pattern 1: Server Components First

Pages and layouts are synchronous and only compose. Data loads in async server components inside the feature. Each page owns its `<Suspense>` boundaries, with a skeleton exported from the same file as the component. There are no `loading.js` files. The pattern:

```
page.js (sync) — <Suspense fallback={<OrdersSkeleton />}><Orders /></Suspense>
  └─► Orders.jsx (async RSC) — checks access, calls the feature's queries
        └─► OrdersClient.jsx ('use client') — handles interactivity
```

`params` and `searchParams` stay promises in the page and are resolved with `.then(...)` inside the boundary.

**Examples:**
- `src/app/(store)/(shop)/products/(catalog)/page.js` → `ProductsResults.jsx` (RSC) → `ProductsInfiniteGrid.jsx` (client)
- `src/app/(store)/(shop)/products/[id]/page.jsx` → `ProductHero.jsx` (RSC) → `ProductActions.jsx` (client)

### Pattern 2: Server Actions as the Mutation Layer

State mutations go through `'use server'` functions in `src/features/<domain>/<domain>-actions.js`. Components call them directly. Each action checks access itself and returns `{ success, ... }` or `{ success: false, error }`. This gives:
- CSRF protection by default
- One result shape for every form
- `updateTag` / `revalidateTag` / `revalidatePath` co-located with the mutation

**Exceptions** that still use Route Handlers: image uploads, tracking and visitor events, abandoned cart sync, file imports (products, NOC sheet), courier sync and cancel, bulk feedback delete, and `PATCH /api/admin/orders/[id]`.

### Pattern 3: `'use cache'` on the Store Shell

`src/components/StoreShell.jsx` loads categories + settings for the header and footer. It uses `'use cache'` with `cacheLife('foreverish')` and `cacheTag(categoryTags.all, settingsTags.all)`. This means:
- The shell is rendered once and cached across all users
- Saving settings or categories in admin expires the tag
- Categories and settings are **never** fetched on every request in production

### Pattern 4: Singleton DB Documents

`Settings`, `HomePage` and `CoverPhoto` use the singleton pattern:
```js
Settings.findOneAndUpdate({ singletonKey: 'site-settings' }, updates, { upsert: true })
```
There is always exactly one document. No query for "which settings doc?", no risk of orphaned docs.

### Pattern 5: Hot-Reload-Safe Model Registration

Model files reuse the registered model. Those whose schema changed often also guard against Next.js HMR keeping a stale one in memory:
```js
const cached = mongoose.models.Product;
if (cached && (!cached.schema.path('newField'))) {
  delete mongoose.models.Product; // Force re-registration
}
export default mongoose.models.Product || mongoose.model('Product', ProductSchema);
```

### Pattern 6: `after()` for Non-Blocking Side Effects

`next/server`'s `after()` hook is used inside `submitOrderAction` to create the invoice and fire emails, tracking events, profile updates, and notifications **after** the HTTP response is returned to the client. The user sees the success screen immediately; side effects happen asynchronously.

### Pattern 7: Split Context Pattern for Cart

The `CartContext` is split into 3 separate contexts (`CartItemsContext`, `CartUiContext`, `CartActionsContext`). Components only subscribe to the slice they need. This avoids unnecessary re-renders — e.g., a button that only calls `addToCart` won't re-render when the cart item list changes.

### Pattern 8: Instant Cart and Wishlist Updates

Cart changes update React state first and are saved to `localStorage` in an effect. The wishlist lives in a small external store (`useSyncExternalStore`): it updates at once and rolls back if the server action fails.

---

## Naming Conventions

| Type | Convention | Example |
|---|---|---|
| Page files | lowercase `page.js` / `page.jsx` | `page.js` |
| Component files | PascalCase `.jsx` | `ProductCard.jsx` |
| Shared library files | camelCase `.js` | `mongooseConnect.js` |
| Feature files | `<domain>-<purpose>.js` | `order-status.js` |
| Admin data components | PascalCase, client half ends in `Client` | `AdminOrders.jsx`, `AdminOrdersClient.jsx` |
| Model files | PascalCase `.js` | `Product.js` |
| Context files | PascalCase `.jsx` | `CartContext.jsx` |
| CSS modules | Tailwind first; one exception | `CheckoutClient.module.css` |
| Route handlers | `route.js` | `route.js` |
| Server actions | `<domain>-actions.js`, functions end in `Action` | `order-actions.js` |

### Field naming inconsistency (technical debt):
- Product model uses `PascalCase` fields: `Name`, `Price`, `Images`, `Category`, `StockStatus`
- All other models use `camelCase`: `storeName`, `customerEmail`, `totalAmount`
- This is a known legacy inconsistency from initial build — see [[TODO#field-naming]]

---

## Data Fetching Architecture

```
src/features/<domain>/<domain>-queries.js   ← reads, one file per domain
  │
  ├─ All functions are server-only ('server-only' import)
  ├─ Storefront reads use 'use cache' + cacheTag() + cacheLife(); tags come from <domain>-cache.js
  ├─ measureDataAccess() (src/lib/measureDataAccess.js) wraps heavier queries to log slow ones
  └─ Projection constants (PRODUCT_CARD_PROJECTION, PRODUCT_DETAIL_PROJECTION, etc.)
       prevent over-fetching from MongoDB
```

**Key data functions:**
- `getStoreSettings()` (settings) → singleton settings
- `getStoreCategories()` (category) → enabled categories
- `getStorefrontHomePage()` (home) → homepage sections with their products
- `getProductsList(filters)` (product) → paginated catalog
- `getProductBySlug(slug)` (product) → single product with cacheTag
- `getAdminDashboardData()` (dashboard) → KPIs + recent orders
- `getAdminProductsPage(filters)` (product) → admin product list
- `getAdminOrdersPage(filters)` (order) → orders with status aggregation
- `getUserOrders(email)` (order) → customer orders

---

## 8. Security Architecture

1.  **Input Validation & Sanitization (Zod):** Orders, reviews, profiles and other customer input are validated with central Zod schemas (`src/lib/validation.js`). This enforces field types, maximum string lengths, and prevents payload inflation. Other admin actions validate by hand.
2.  **Authentication:** NextAuth.js handles session management. Protected actions verify the session via `getServerSession()`.
3.  **Admin Authorization:** Guards live in `src/features/user/user-guards.js`, staff permissions in `src/features/user/user-permissions.js`. Every page component, action and route checks access itself.
4.  **Owner:** Only emails in `ADMIN_EMAIL` / `ADMIN_EMAILS` may manage admin emails and staff.
5.  **Demo Mode:** The guards still refuse `session.user.isDemo`, but no login sets it any more.

| Concern | Mechanism |
|---|---|
| Admin page access | `src/proxy.js`, then `requireAdmin({ permission })` → redirect to `/admin/login` or `/admin` |
| Admin API access | `requireApiAdmin({ permission })` → 401 / 403 JSON |
| Admin Server Actions | `requireApiAdmin()` or `hasPermission(session, permission)` in every action |
| Staff and admin emails | Owner only |
| Rate limiting | `src/lib/rateLimit.js`, in `src/proxy.js` and in public actions |
| User account banning | `User.disabled` → JWT callback returns `null` |
| Force logout | `User.forceLogoutAt` vs `token.iat` comparison |
| HTML injection | `sanitize-html` on all rich text before render |
| Cloudinary upload security | Server-signed upload signatures (never expose API secret client-side) |
| CAPI user data | SHA-256 hashed before sending to Meta/TikTok |

---

## Caching Strategy

| Data | Cache Strategy | Invalidated by |
|---|---|---|
| Store shell | `'use cache'` + `cacheLife('foreverish')` + tags `settings`, `categories` | Settings and category actions |
| Products list | Tags `products`, `product-lists` | Product actions, stock changes |
| Single product | Tag `product-${slug or id}` | Product edit/delete, stock changes |
| Home page | Tags `home-page-v3`, `home-page`, `home-sections`; rebuilt daily | HomePage builder, product and category actions |
| Reviews | Tags `all-reviews`, `reviews-${productId}`, `storefront-testimonials` | Review actions |
| Product feeds | Tag `feeds` plus product, category and settings tags | Same as those tags |
| Admin dashboard | `cacheLife('adminDashboard')` + tag `admin-dashboard` | Order, product and vendor actions |
| Admin orders | Not cached | — |

Tag names are defined in each feature's `<domain>-cache.js`. `refreshProduct()` in `src/features/product/product-refresh.js` expires everything that shows one product.

---

## Deployment Notes

- **Env detection:** `process.env.VERCEL === '1'` or `AWS_LAMBDA_FUNCTION_NAME` selects the smaller serverless DB pool
- **`NEXT_PHASE`:** Build-time detection uses a larger DB pool and lets the homepage build without a database
- **`next.config.mjs`:** `allowedDevOrigins` set for local network access (192.168.1.100)
- **MongoDB driver:** Pool size 10 on serverless (25 elsewhere, 30 while building), `bufferCommands: false` (fail fast if no connection)

---

*Next: [[API-Routes-and-Models]] · [[Flows-and-Workflows]] · [[TODO]]*
