# Skills and TechStack

**Part of:** [[Index]] · **See also:** [[Architecture]], [[Flows-and-Workflows]]

---

## Overview

China Unique Store is a full-stack Pakistani e-commerce application. The entire tech stack is chosen for a single-developer workflow where the same person writes the API, the database layer, and the UI. Every dependency serves a clear, auditable purpose.

---

## 1. Core Framework — Next.js 16 (App Router)

| Detail | Value |
|---|---|
| Version | `next@^16.5.3` (React `^19.3.1`) |
| Router | App Router (`src/app/`) |
| Rendering modes used | RSC (default), `'use client'`, `'use cache'` |
| Config file | `next.config.mjs` |

**Why:** Next.js App Router gives Server Components, Server Actions, built-in caching (`cacheLife`, `cacheTag`, `revalidateTag`), and metadata APIs — all without a separate backend server. The `'use cache'` directive (Next 16 / PPR) is used on the store shell (`src/components/StoreShell.jsx`) to serve categories and settings from cache with `cacheLife('foreverish')`.

**Where:** Every file under `src/app/`. Layout hierarchy: `RootLayout` → `StoreLayout` → page-level. Pages only compose; the code they use lives in `src/features/<domain>/`.

**Key next.config options enabled:**
- `reactCompiler: true` — auto-memoisation, with `turbopackRustReactCompiler`
- `cacheComponents: true` — `'use cache'`, `cacheTag`, `cacheLife`
- `partialPrefetching: true` — links prefetch the static part of a page
- `serverActions.bodySizeLimit: '4mb'` — long descriptions and bulk edits

---

## 2. Database — MongoDB + Mongoose

| Detail | Value |
|---|---|
| Driver | `mongodb@8.0.0` for scripts; `mongoose@9.13.6` uses its own 7.9.x driver |
| Connection helper | `src/lib/mongooseConnect.js` |
| Models folder | `src/models/` |

**Why:** MongoDB is schema-flexible for a fast-moving product. Mongoose adds strict schema validation, virtual indexes, and the hot-reload-safe model caching pattern (the `delete mongoose.models.X` guard on every model file).

**Connection strategy:**
- Global singleton (`global.__mongooseConnection`) prevents cold-start churn in serverless
- Pool size: 10 max on Vercel/Lambda, 25 elsewhere, 30 while building
- `serverSelectionTimeoutMS: 15000`, `autoIndex` and `autoCreate` off
- TTL index on Orders: trashed orders auto-purge after 50 days

**21 Models:**

| Model | Purpose |
|---|---|
| `User` | Google OAuth users + admin accounts |
| `Product` | Catalog items with SEO, discount, vendor, stock fields |
| `Category` | Taxonomy with `showOnHome`, `sortOrder` |
| `Order` | COD/bank deposit orders with `secureToken`, status pipeline, soft-delete |
| `OrderLog` | Append-only audit trail for order status changes |
| `Coupon` | Discount codes (percentage, fixed, free shipping) |
| `Vendor` | Sourcing suppliers referenced from products |
| `Review` | Product reviews (moderated: Pending / Approved / Rejected) |
| `Notification` | Admin notification center feed |
| `Settings` | Singleton site config (shipping, tracking, branding, etc.) |
| `HomePage` | Singleton drag-and-drop homepage section builder |
| `CoverPhoto` | Singleton hero slides edited on `/admin/cover-photos` |
| `StockRequest` | Out-of-stock "notify me" capture form |
| `Invoice` / `Payment` | Invoices and payments received |
| `ManualCustomer` | Customers added by admins |
| `Counter` | Atomic invoice and payment numbers |
| `AbandonedCart` | Carts left at checkout |
| `Feedback` | Website feedback |
| `NewsletterSubscriber` | Newsletter email addresses |
| `DailyTraffic` | Visits per day and city |

---

## 3. Authentication — NextAuth v4

| Detail | Value |
|---|---|
| Package | `next-auth@^4.24.15` |
| Config | `src/features/user/user-auth.js` |
| Session strategy | JWT |
| Providers | Google OAuth + Credentials (admin password) |

**Why:** NextAuth handles the entire OAuth dance, JWT management, and session callbacks in one library. Credentials provider is used for the admin password login, checked with `bcryptjs` against the `ADMIN_PASSWORD_HASH` env var.

**Custom JWT callbacks:**
- Checks `isAdminEmail()` against env vars AND `Settings.adminEmails` / `Settings.staffMembers` in the DB
- On every JWT refresh, queries DB for `User.disabled` + `User.forceLogoutAt` → invalidates JWT if user is banned or force-logged-out
- `session.user.isAdmin` and `session.user.permissions` custom fields propagated to client

**Where:**
- Config: `src/features/user/user-auth.js`
- API route: `src/app/api/auth/[...nextauth]/route.js`
- Admin guards: `src/features/user/user-guards.js` (`requireAdmin()`, `requireApiAdmin()`)
- Staff permissions: `src/features/user/user-permissions.js`, `src/features/user/user-staff-roles.js`
- Client provider: `src/components/AuthProvider.jsx` → wraps `SessionProvider`

---

## 4. State Management — React Context

| Detail | Value |
|---|---|
| Cart | `src/features/cart/providers/CartContext.jsx` — 3 split contexts |
| Wishlist | `src/features/product/providers/WishlistContext.jsx` — `useSyncExternalStore` |
| Persistence | `localStorage` (key: `china_unique_items_cart_v2`) |

**Why:** No Redux or Zustand — the Context API is sufficient for a cart and wishlist. Three separate contexts (`CartItemsContext`, `CartUiContext`, `CartActionsContext`) prevent re-renders in consumers that only need one slice.

**Cart features:**
- State updates at once and is saved to `localStorage` in an effect
- `startTransition` wrapping for non-urgent state
- `normalizeCartItem()` handles price/discount resolution at add-time
- Full CRUD: `addToCart`, `removeFromCart`, `updateQuantity`, `replaceCart`, `clearCart`

**Wishlist features:**
- Guest wishlist → `localStorage`; signed-in users → synced to `User.wishlist` DB field via Server Actions (loaded from `/api/wishlist`)
- Fires `AddToWishlist` Meta Pixel + CAPI event on add

---

## 5. UI Component Library — Base UI + shadcn/ui + Lucide

| Package | Version | Used for |
|---|---|---|
| `@base-ui/react` | ^1.10.0 | shadcn `base-nova` components and composition via `render` |
| `lucide-react` | ^1.95.0 | All icons throughout the app |

**shadcn/ui components** (in `src/components/ui/`): `accordion`, `alert`, `alert-dialog`, `avatar`, `badge`, `breadcrumb`, `button`, `card`, `carousel`, `checkbox`, `combobox`, `dialog`, `drawer`, `dropdown-menu`, `empty`, `field`, `input`, `label`, `pagination`, `popover`, `scroll-area`, `select`, `separator`, `sheet`, `sidebar`, `skeleton`, `switch`, `table`, `tabs`, `textarea`, `toggle-group`, `sonner`, `spinner`

**Config:** `components.json` at root — `tailwind` CSS variables, `@/components/ui` path alias.

---

## 6. Styling — Tailwind CSS v4

| Detail | Value |
|---|---|
| Package | `tailwindcss@^4.2.2` |
| PostCSS | `@tailwindcss/postcss@^4.2.2` |
| Utilities | `tailwind-merge@^3.5.0`, `clsx@^2.1.1`, `class-variance-authority@^0.7.1` |
| Animations | `tw-animate-css@^1.4.0` |

**Why:** Tailwind v4 uses CSS-native custom properties and the `@layer` cascade — no config file required. `clsx` + `tailwind-merge` = the `cn()` utility that merges conditional classes safely. `cva` is used inside shadcn components for variant-based styling.

**Global CSS:** `src/app/globals.css` and `src/app/theme.css` — design tokens, component base styles, animations. Admin-only styles are in `src/app/admin/admin.css`.

---

## 7. Image Management — Cloudinary

| Detail | Value |
|---|---|
| Package | `cloudinary@^2.9.0` |
| Upload flow | Client → `/api/cloudinary-sign` (gets signed URL) → direct upload to Cloudinary CDN → returns `public_id`, `secure_url`. Falls back to `/api/cloudinary-upload` |
| Optimization | `src/lib/cloudinaryImage.js` — `optimizeCloudinaryUrl()` adds quality/format transforms |
| Blur placeholders | `src/app/api/images/placeholder` endpoint generates `blurDataURL` via `src/lib/imagePlaceholders.js` |

**Why:** Cloudinary handles all resizing, format conversion (WebP), and CDN delivery. The signed-upload pattern keeps secrets server-side. Blur placeholder base64 strings are stored directly in MongoDB alongside image URLs for instant LCP.

---

## 8. Drag-and-Drop — @dnd-kit

| Package | Version | Used for |
|---|---|---|
| `@dnd-kit/core` | ^6.3.1 | DnD engine |
| `@dnd-kit/sortable` | ^10.0.0 | Sortable list wrapper |
| `@dnd-kit/utilities` | ^3.2.2 | CSS transform helpers |

**Why:** Powers the admin **Homepage Builder** (`src/features/home/components/admin/HomePageBuilderClient.jsx`) and the reordering of cover photos, categories, category showcases and featured products. Lightweight, accessible, no jQuery/DOM-manipulation.

---

## 9. Carousel — native scroll snap

No package. `src/components/ui/carousel.jsx` is a CSS scroll-snap strip, used by `CategoryProductSlider.jsx` and `HomeTestimonialsCarousel.jsx`. `ProductGallery.jsx` and `HomeProductSlider.jsx` scroll the same way with their own markup.

**Why:** The browser moves the strip off the main thread, so swipes stay smooth while the page is busy. A JavaScript carousel has to run on every frame.

---

## 10. Email — Resend

| Detail | Value |
|---|---|
| Package | `resend@^6.9.4` |
| Client | `src/lib/email.js` |
| Templates | `src/features/order/order-email-templates.js` (inline HTML, ~61 KB) |
| Triggers | Order placed (`submitOrderAction`) and order delivered, via `next/server` `after()` hook |
| Sent to | Admin recipients (from `ADMIN_EMAIL` / `ADMIN_EMAILS` env) + customer |

**Why:** Resend is simple, developer-first, and requires no SMTP server. The `after()` Next.js hook ensures emails fire **after** the response is sent to the user (non-blocking).

**Email types:** `generateOrderEmailHtml` (admin alert), `generateCustomerOrderConfirmationHtml` (customer receipt), `generateCustomerOrderDeliveredHtml` (delivered).

---

## 11. Marketing Pixel Tracking — Meta + TikTok CAPI

| Package/API | Where |
|---|---|
| Meta Pixel (client) | `src/features/analytics/components/TrackingScripts.jsx` injects `fbq` script |
| Meta CAPI (server) | `src/features/analytics/analytics-server-tracking.js` → `graph.facebook.com/v20.0` |
| TikTok Events API | `src/features/analytics/analytics-server-tracking.js` → `business-api.tiktok.com` |
| Client helper | `src/features/analytics/analytics-client-tracking.js` |

**Why:** Server-side CAPI deduplication (using `eventID`) is essential for iOS 14.5+ privacy changes. Both pixel and CAPI fire with the same `eventID` so Meta deduplicates.

**Events tracked:** `PageView`, `ViewContent`, `AddToCart`, `AddToWishlist`, `Search`, `InitiateCheckout`, `Purchase`.

**Configurable:** Pixel IDs and access tokens come from the `Settings` DB doc or env vars (for Meta, env vars win) — toggled via `Settings.trackingEnabled`.

---

## 12. PDF / Invoice Generation — jsPDF + ExcelJS

| Package | Purpose |
|---|---|
| `jspdf@^4.2.0` + `jspdf-autotable@^5.0.7` | Customer/admin PDF invoices |
| `exceljs@^4.4.0` | Excel order export (bulk download) |
| `html-to-image@^1.11.13` + `html2canvas@^1.4.1` | Screenshot/image export utilities |

**Why:** Admin needs to generate printable invoices without an external service. The `src/features/invoice/invoice-generator.js` produces branded PDFs client-side. Order slips and sales reports use `src/features/order/order-pdf-export.js` and `src/features/order/order-excel-export.js`.

---

## 13. Charts — Recharts

| Detail | Value |
|---|---|
| Package | `recharts@^3.8.0` |
| Component | `src/features/dashboard/components/admin/DashboardChart.jsx` |

**Why:** Recharts provides React-native charting for the admin dashboard revenue/orders analytics. Used for the area chart on the main `/admin` page.

---

## 14. Searchable lists — Base UI Combobox

| Detail | Value |
|---|---|
| Package | `@base-ui/react/combobox` |
| Used in | `src/components/ui/inline-combobox.jsx`, `src/components/ui/combobox.jsx` |

**Why:** Supports city, vendor and product lookup with keyboard navigation.

---

## 15. Toast Notifications — Sonner

| Detail | Value |
|---|---|
| Package | `sonner@^2.0.7` |
| Global | `<Toaster />` from `src/components/ui/sonner.jsx` (top center) in `RootLayout` |

**Why:** Non-blocking dismissible toasts for cart feedback, form submission results, and admin mutations. Used throughout via `import { toast } from 'sonner'`.

---

## 16. SWR — Data Fetching in Admin

| Detail | Value |
|---|---|
| Package | `swr@^2.4.1` |
| Used in | `AdminNotificationCenter.jsx`, `AdminNotificationsClient.jsx`, `src/features/order/hooks/useOrderCatalog.js` |

**Why:** SWR is used in admin panels where Client Components need fresh data (notification polling, product search in the order form).

---

## 17. Date Utilities — date-fns

| Detail | Value |
|---|---|
| Package | `date-fns@^4.1.0` |
| Used for | Date formatting in the admin order list and restock requests |

---

## 18. HTML Sanitisation — sanitize-html

| Detail | Value |
|---|---|
| Package | `sanitize-html@^2.17.3` |
| Used in | `src/lib/richText.js` — sanitizes product descriptions and custom page content before rendering via `dangerouslySetInnerHTML` |

---

## 19. AI / SEO Generation — Google Generative AI

| Detail | Value |
|---|---|
| Package | None, plain `fetch` to the Gemini REST API |
| Model | `gemini-2.5-flash` |
| Code | `src/features/product/product-seo-generator.js` |

**Why:** Powers the admin **"Generate SEO"** feature (`generateProductSeoAction`) — takes product name/category/description and returns AI-generated `seoTitle`, `seoDescription`, `seoKeywords`.

---

## 20. Drawer — Base UI

| Detail | Value |
|---|---|
| Package | `@base-ui/react/drawer` |
| Used in | `src/components/ui/drawer.jsx` — mobile bottom-sheet drawers |

---

## 21. Typography — next/font

Loaded via `next/font/google`:
- `Plus_Jakarta_Sans` → `--font-sans`, in `src/app/layout.js`
- `Geist_Mono` → `--font-geist-mono`, in `src/app/admin/layout.js` only

---

## 22. Development Tools

| Tool | Purpose |
|---|---|
| `eslint@^10` + `@next/eslint-plugin-next` | JS and JSX linting with Next.js Core Web Vitals rules |
| `typescript@^7` | `npx tsc` runs TypeScript 7 |
| `.npmrc` | Custom npm registry config |

---

## Environment Variables Summary

| Var | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB Atlas connection string |
| `NEXTAUTH_SECRET` | JWT signing secret |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | OAuth |
| `ADMIN_EMAIL` / `ADMIN_EMAILS` | Owners: static admin whitelist, may manage staff |
| `ADMIN_PASSWORD_HASH` | bcrypt hash for the admin credentials login |
| `RESEND_API_KEY` | Email delivery |
| `CLOUDINARY_CLOUD_NAME` / `API_KEY` / `API_SECRET` | Image uploads |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL for tracking/SEO |
| `GEMINI_API_KEY` | AI SEO generation |
| `PUSHER_APP_ID` / `PUSHER_SECRET` / `NEXT_PUBLIC_PUSHER_KEY` / `NEXT_PUBLIC_PUSHER_CLUSTER` | Live visitors |
| `NOC_PORTAL_1_USERNAME` / `_PASSWORD` / `_SIGNATURE` (also `NOC_PORTAL_2_*`) | NOC courier |

---

*Next: [[Architecture]] · [[Flows-and-Workflows]] · [[API-Routes-and-Models]]*
