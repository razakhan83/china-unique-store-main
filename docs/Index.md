# Index — China Unique Store: Second Brain

> **Last Updated:** December 2026
> **Site:** China Unique Store — Premium kitchenware, home decor, and lifestyle products for modern Pakistani homes.  
> **Stack:** Next.js 16 · React 19 · MongoDB · Mongoose · NextAuth v4 · Tailwind CSS v4 · Cloudinary  
> **Status:** 4 months old, production-live, single-developer codebase

---

## Knowledge Graph

```
                    ┌─────────────┐
                    │  [[Index]]  │  ← You are here
                    └──────┬──────┘
                           │
         ┌─────────────────┼──────────────────┐
         ▼                 ▼                  ▼
┌─────────────────┐ ┌──────────────┐ ┌──────────────────────┐
│ [[Skills-and-   │ │[[Architecture│ │[[API-Routes-and-     │
│  TechStack]]    │ │]]            │ │Models]]              │
└────────┬────────┘ └──────┬───────┘ └──────────┬───────────┘
         │                 │                     │
         └────────┬────────┘                     │
                  ▼                              │
         ┌────────────────┐                      │
         │ [[Flows-and-   │◄─────────────────────┘
         │  Workflows]]   │
         └────────┬───────┘
                  │
                  ▼
           ┌────────────┐
           │  [[TODO]]  │
           └────────────┘
```

---

## Documents

| Document | Description |
|---|---|
| [[Skills-and-TechStack]] | Every dependency, library, and tool — **WHY** and **WHERE** used |
| [[Architecture]] | Folder structure, architectural patterns, naming conventions, security, caching |
| [[Flows-and-Workflows]] | Step-by-step data flows: auth, cart, checkout, order, admin, tracking |
| [[API-Routes-and-Models]] | All MongoDB schemas, API routes, server actions, pages, and key components |
| [[TODO]] | Technical debt, bugs, missing features, and improvement tasks |

---

## Project Summary

China Unique Store is a **full-stack Pakistani e-commerce platform** built as a Next.js 16 monolith. The same codebase serves:
- **Customer-facing store** (`/`, `/products`, `/checkout`, `/orders`, `/wishlist`)
- **Admin panel** (`/admin/...`) with full store management
- **Route Handlers** (`/api/...`), mostly reads, for client components and external integrations

Business code is grouped by domain in `src/features/<domain>/`; `src/app/` only holds routes. See [[Architecture]].

### Core Capabilities

| Feature | Status |
|---|---|
| Product catalog with categories, search, filters, pagination | ✅ Live |
| Product detail pages with SEO metadata, image gallery, reviews | ✅ Live |
| Cart (localStorage, instant updates) and abandoned cart list | ✅ Live |
| Wishlist (localStorage for guests, DB sync for logged-in users) | ✅ Live |
| Checkout with COD / Bank Deposit, city-based shipping | ✅ Live |
| Coupon codes (percentage, fixed amount, free shipping) | ✅ Live |
| Order management (status pipeline, tracking, invoice PDF) | ✅ Live |
| Admin dashboard with KPIs and charts (Recharts) | ✅ Live |
| Google OAuth + admin password, staff roles with permissions | ✅ Live |
| Drag-and-drop homepage builder (dnd-kit) | ✅ Live |
| Cloudinary image upload with blur placeholders | ✅ Live |
| Email notifications (Resend) — admin alert + customer receipt | ✅ Live |
| Meta Pixel + CAPI server-side deduplication | ✅ Live |
| TikTok Events API integration | ✅ Live |
| AI SEO generation (Google Gemini) | ✅ Live |
| Facebook product catalog XML feed | ✅ Live |
| Stock request ("Notify Me") capture form | ✅ Live |
| Newsletter sign-up with admin subscriber list | ✅ Live |
| Admin notification center (order, review, user events) | ✅ Live |
| Vendor / sourcing management system | ✅ Live |
| Custom pages editor (About Us, Privacy Policy, etc.) | ✅ Live |
| Soft-delete + TTL auto-purge for orders (50 days) | ✅ Live |
| JWT-based force logout and user ban system | ✅ Live |

---

## Key Technology Decisions

| Decision | Rationale |
|---|---|
| **Next.js App Router** over Pages Router | RSC, Server Actions, `use cache` directive, no separate API server needed |
| **MongoDB** over PostgreSQL | Schema flexibility for fast-moving product, easier horizontal scaling |
| **NextAuth v4** over custom auth | Handles Google OAuth + JWT management + session callbacks |
| **Feature folders** (`src/features/<domain>/`) | Queries, actions, cache tags and components of one domain sit together |
| **Server Actions** over REST for mutations | CSRF-safe, co-located cache invalidation, no client fetch boilerplate |
| **`after()` hook** for email/tracking | Non-blocking — user sees success immediately, side effects run after response |
| **Split Cart Contexts** | Prevents re-renders on unrelated state slices |
| **Cloudinary** for images | CDN + transforms + blur placeholders stored in MongoDB |
| **Resend** for email | Simpler than SMTP, developer-first API |
| **`cacheLife('foreverish')`** on store shell | Categories and settings rarely change; cache dramatically reduces DB hits |

---

## Environment Variables Checklist

```env
MONGODB_URI=                     # MongoDB Atlas connection string
NEXTAUTH_SECRET=                 # JWT signing secret (generate with openssl rand)
NEXTAUTH_URL=                    # Production URL (https://yourdomain.com)
GOOGLE_CLIENT_ID=                # Google Cloud OAuth client ID
GOOGLE_CLIENT_SECRET=            # Google Cloud OAuth client secret
ADMIN_EMAIL=                     # Owner email
ADMIN_EMAILS=                    # Additional owners (comma-separated)
ADMIN_PASSWORD_HASH=             # bcrypt hash of the admin login password
RESEND_API_KEY=                  # Resend API key for email
CLOUDINARY_CLOUD_NAME=           # Cloudinary cloud name
CLOUDINARY_API_KEY=              # Cloudinary API key
CLOUDINARY_API_SECRET=           # Cloudinary API secret
NEXT_PUBLIC_SITE_URL=            # Public canonical URL
GEMINI_API_KEY=                  # Google Gemini AI key (for SEO generation)
```

---

## Critical Files Quick Reference

| File | What it does |
|---|---|
| `src/features/order/order-actions.js` | Checkout and all order mutations — the most important file |
| `src/features/product/product-queries.js` | Catalog, search, product page and admin product reads |
| `src/features/product/product-actions.js` | Product, wishlist and restock mutations |
| `src/features/settings/settings-queries.js` | Store settings, read by almost every page |
| `src/features/user/user-auth.js` | NextAuth config — JWT callbacks, admin detection, force logout |
| `src/features/user/user-guards.js` | `requireAdmin()` and `requireApiAdmin()` |
| `src/proxy.js` | Admin protection, rate limits, 404 for unknown store URLs |
| `src/lib/mongooseConnect.js` | Cached DB connection with serverless-aware pool size |
| `src/features/cart/providers/CartContext.jsx` | Cart state — split into 3 contexts |
| `src/features/product/providers/WishlistContext.jsx` | Wishlist — guest localStorage + logged-in DB sync |
| `src/components/StoreShell.jsx` | `'use cache'` store shell — most critical perf optimization |
| `src/features/order/order-fulfillment.js` | Resolves item prices from DB at checkout |
| `src/features/order/order-inventory.js` | The only place orders change product stock |
| `src/features/order/order-checkout-pricing.js` | Shipping + coupon discount calculation |
| `src/features/analytics/analytics-server-tracking.js` | Meta CAPI + TikTok server-side event relay |
| `src/features/order/order-email-templates.js` | All email HTML templates |
| `src/features/invoice/invoice-generator.js` | jsPDF invoice builder |
| `src/models/Settings.js` | Singleton document — controls almost everything |
| `src/models/Order.js` | Most complex model — 10+ fields added iteratively |
| `src/models/Product.js` | Core catalog model with vendor snapshots and indexing |
| `next.config.mjs` | React compiler, cache config, security headers, image domains |

---

## Top Priorities from [[TODO]]

| # | Priority | Task |
|---|---|---|
| 1 | 🔴 Critical | Replace `$regex` product search with MongoDB Atlas Search |
| 2 | 🔴 Critical | Add Zod input validation to the remaining Server Actions |

Done since that list was written: actions and data split by domain, rate limiting on public APIs, JSON-LD on product pages.

---

*Open any document in Obsidian Graph View to see the knowledge connections.*
