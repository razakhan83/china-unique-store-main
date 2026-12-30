# Verified Performance Audit & DevTools Profiling Report
**Repository:** `razakhan83/china-unique-store-main`  
**Stack:** Next.js `16.5.3` (Turbopack, Cache Components, `partialPrefetching: true`, `reactCompiler: true`) · React `19.3.1` · Tailwind CSS `4.3.5` · Mongoose `9.13.6`  
**Mode:** **Read-only audit — zero repository source files were modified** (`git status --short` verified clean).  
**Test Environment:** Fresh production build (`npm run build`, 192/192 static/PPR routes) running locally against a seeded Docker MongoDB 7 instance (8 categories, 64 products with 3 images/product, 10 home sections, 8 reviews, 40 orders). Profiled in real Chromium via **Chrome DevTools MCP** at both **1× CPU (desktop)** and **4× CPU slowdown + Slow 4G (390×844×2 touch mobile)**.

> [!IMPORTANT]
> **Why your friend said this repo can still be 10× faster:**  
> This codebase has *already* nailed the obvious 101 optimizations (App Router, Cache Components, React Compiler, separate `admin.css`, dynamic imports for `recharts`/`jspdf`/`exceljs`, Lighthouse Accessibility/Best Practices/SEO/Agentic Browsing all **100/100**).  
> The remaining bottlenecks are **hidden, compounding micro-lags** that synthetic checks miss: CSS `:has()` + inherited custom property restyles on scroll (**316 ms freezes on mobile**), **3,281–3,568 DOM nodes** (31.5% inline SVGs), **1.0–1.5 MB decoded JS**, **56 hidden images eagerly downloaded on desktop**, **duplicate RSC prefetch storms**, **over-broad cache invalidation on every order**, and **tracking pixels hidden from Lighthouse** that fire on real users' very first tap.

---

## 1. Executive Benchmark Summary (Measured Live)

| Metric | Desktop (`1×` CPU, no throttle) | Mobile (`4×` CPU, Slow 4G, 390×844) | Target ("Fastest on Planet") |
|---|---:|---:|---:|
| **Home HTML size** | **797 KB** raw / 55.2 KB gz | **797 KB** raw / 55.2 KB gz | < 120 KB raw / < 20 KB gz |
| **Home JS loaded on cold load** | **44 requests** · **1,394.8 KB** decoded (25 initial: 970 KB / **317.7 KB gz**) | Same (plus RSC prefetches) | < 100 KB gz total |
| **PDP JS loaded (`/products/premium-item-1`)** | **44 requests** · **1,474.5 KB** decoded (27 initial: 1,079 KB / **355.1 KB gz**) | Same | < 120 KB gz total |
| **Checkout JS (`/checkout`)** | 29 initial chunks · **1,118 KB** raw / **370.7 KB gz** | Same | < 120 KB gz total |
| **Storefront CSS (`0vppcbrcokzjm.css`)** | **178.7 KB** raw / 30.0 KB gz (**103 `:has()` rules**) | Same | < 60 KB raw / < 12 KB gz |
| **Home DOM nodes** | **3,281 live** (3,568 trace peak) · **1,035 SVG nodes (31.5%)** | **3,462 trace peak** | < 1,000 nodes |
| **Network requests on `/` cold load** | **82 requests** (22+ duplicate RSC prefetches) | 82 requests | < 20 requests |
| **LCP** | 300 ms (16 ms TTFB + 284 ms render delay) | **2,068 ms** (566 ms TTFB + **1,502 ms render delay**) | < 1,000 ms mobile |
| **CLS** | 0.00 | 0.00 | 0.00 |
| **Forced synchronous reflow (cold load)** | **88 ms** | Multiple layout updates totaling **201 ms** | 0 ms |
| **Style recalculations > 40 ms (cold load)** | 2 events (**86 ms**, 1,991 nodes affected) | **10 events totaling 883 ms** (peaks **166 ms**, **157 ms**) | < 15 ms |
| **`data-nav-hidden` toggle (scroll hide/show)** | **33.3 ms / 23.1 ms** (avg **21.3 / 22.8 ms** vs **0.3 / 0.0 ms** control) | **316.2 ms / 286.3 ms** (avg **219.1 / 230.6 ms**) | **< 2 ms** |
| **Simulated scroll frames (240px × 10)** | — | Max **202.3 ms (4.9 FPS)** · Avg **75.3 ms (13.3 FPS)** · **6/10 dropped** | ≤ 16.7 ms (60 FPS) |
| **Product card wishlist heart → paint** | — | **234.3 ms** (> 200 ms INP limit) | < 50 ms |
| **Add to Cart → paint** | — | **470.8 ms** (cold) / **272.7 ms** (warm 1st) / **114.0 ms** (2nd) | < 50 ms |
| **404 Product TTFB (`/products/does-not-exist-xyz`)** | **220.4 ms** (vs **10.1 ms** real product — **21.8× slower**) | — | < 30 ms |

### Route Payload Comparison (Production Build)

| Route | HTML (Raw / Gz) | Initial JS Chunks (Raw / Gz) | Inline SVGs | `<img>` tags |
|---|---:|---:|---:|---:|
| `/` (Home) | **797 KB** / 55.2 KB | 25 chunks · **970 KB** / 317.7 KB | **358** (**183.3 KB**) | **148** |
| `/products/premium-item-1` (PDP) | 277 KB / 35.5 KB | 27 chunks · **1,079 KB** / 355.1 KB | 106 (50.2 KB) | 20 |
| `/products` (Catalog) | 92 KB shell / **400 KB streamed** | 29 chunks · **1,121 KB** / 371.2 KB | 37 (17.8 KB) | 0 (shell) |
| `/checkout` | 96 KB / 16.4 KB | 29 chunks · **1,118 KB** / 370.7 KB | 5 (3.9 KB) | 0 |
| `/cart` | 135 KB / 21.3 KB | 23 chunks · **913 KB** / 295.8 KB | 37 (17.8 KB) | 0 |
| `/categories` | 141 KB / 21.0 KB | 23 chunks · **901 KB** / 291.2 KB | 39 (18.4 KB) | 24 |

> [!NOTE]
> Lighthouse non-performance scores on mobile `/` were: **Accessibility 100**, **Best Practices 100**, **SEO 100**, **Agentic Browsing 100** (only `label-content-name-mismatch` failed).

---

## 2. Prioritized Findings (Every Finding Verified)

### Priority Overview

| # | Severity | Area | Finding | Verified Impact |
|---|:---:|---|---|---|
| 1 | **P0** | Scroll Jank / CSS | `html[data-nav-hidden]` + `body:has()` mutating inherited `--toast-top` | **219–316 ms freeze** on mobile scroll (**>118× slower** than direct transform: `1.85 ms`) |
| 2 | **P0** | Network / Desktop | All 56 desktop `ProductCard`s eagerly download `opacity: 0` hover images | **56/56** hidden secondary images fetched & decoded (**2× image bandwidth**) |
| 3 | **P0** | LCP / Hero | `HeroSlider` mounts slides `0`, `1`, and `N-1` inside viewport simultaneously | **3/3 hero images** fetched immediately, competing with LCP |
| 4 | **P0** | DOM / HTML | **358 inline SVGs (183.3 KB)** = **1,035 SVG DOM nodes** (31.5% of DOM) | Drives **3,281–3,568 DOM nodes** & **883 ms** mobile style recalcs |
| 5 | **P0** | JS / RSC Bloat | **970–1,475 KB JS** + `ProductCard` is `'use client'` + Checkout loads Navbar/StoreShell | **1.4–1.5 MB decoded JS**; **174.8 KB** RSC payload (65 full product objects) |
| 6 | **P0** | Caching | `refreshProduct()` calls `revalidateTag(productTags.lists, { expire: 0 })` on **every order** | Every single order wipes Home, Catalog, Search, and Slug list caches immediately |
| 7 | **P1** | Network | **Duplicate RSC prefetch storm** on `/` load (+ `MobileBottomNav` prefetches on desktop) | **82 total requests**; 4× prefetches for `/auth/signin`, `/orders`, `/wishlist`, `/contact-us`, `/categories` |
| 8 | **P1** | Real-User INP | `TrackingScripts` & `useVisitorTracker` **skip Lighthouse**, load on real user's 1st tap | Synthetic audits miss FB/TikTok pixel + Pusher WS + `/api/geo` firing mid-tap |
| 9 | **P1** | Re-renders | `AuthProvider` → `useSession()` fires on **4+ header/root components** + `/api/auth/session` on guests | Wasted guest HTTP request + re-renders Navbar, Account, BottomNav, Wishlist |
| 10 | **P1** | Re-renders / INP | `WishlistContext` double-reads `localStorage`, creates new object/array refs, `O(n)` `.includes()` | **234.3 ms** heart-click → paint on 4× CPU |
| 11 | **P1** | Micro-Lag / INP | `CartContext` redundant `localStorage.setItem` on mount + `ProductActions` **140 ms fake delay** + blur anim | **272.7–470.8 ms** Add-to-Cart → paint on 4× CPU |
| 12 | **P1** | DB / Security | `proxy.js` → `/api/store-path` → `getProductBySlug` runs 2 unindexed full-collection `$regex` scans | **220.4 ms** 404 TTFB (**21.8× slower**) & DoS vector on random `/products/<junk>` |
| 13 | **P1** | DB / Queries | `getProductsForHomeCategorySectionsRaw` has **no `.limit()`**; unindexed search `$regex` | Loads entire category catalog into RAM/JS before slicing to 8 items |
| 14 | **P1** | Images | `images: { unoptimized: true }` disables Next.js `srcset` — single hardcoded Cloudinary width | 960×960 downloaded on 360 px phones for PDP/lead card; hardcoded `f_avif` |
| 15 | **P1** | CSS / GPU | `SectionDoodleBackground` full-bleed SVG `<pattern>` + `mask-composite: intersect` | Heavy GPU/software rasterization across tinted home sections during mobile scroll |
| 16 | **P2** | Hooks / Micro-Lag | `useIsPageInUse` runs `closest()` + timer churn on **every `pointermove`/`scroll`** (unduplicated) | Unnecessary main-thread overhead at 60–120 Hz |
| 17 | **P2** | Timers | `FlashSaleTimer` ticks `new Date()` twice per card every 1s for static badges/prices | 100+ redundant date parses/sec when only expiry timeout is needed |
| 18 | **P2** | Scroll / Layout | `content-visibility: auto` heights mismatch actual DOM by **104–112 px/section** | Scrollbar jumps during scroll + `NavbarAutoHide` `ResizeObserver` reads `scrollHeight` |
| 19 | **P2** | Network / API | Public APIs missing `Cache-Control`; PDP fires `/api/reviews/check-permission` for empty guests | Unnecessary origin/DB hits on every page view |
| 20 | **P2** | Assets / Bundle | `MobileSearchOverlay` downloaded on desktop; `StoreLogo` double URL (`e_trim/`) + `fetchPriority="high"`; `og image new .jpg` = **1.3 MB** | Wasted JS chunks, duplicate logo fetch competing with LCP, broken WhatsApp OG (>300 KB) |

---

## 3. Deep-Dive Findings & Evidence

### P0-1 · `html[data-nav-hidden]` + `body:has()` Causes 219–316 ms Scroll Freezes
- **Files:** [NavbarAutoHide.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/components/NavbarAutoHide.jsx#L10-L12), [theme.css](file:///home/antigravity/razakhan83/china-unique-store-main/src/app/theme.css#L466-L474), [theme.css](file:///home/antigravity/razakhan83/china-unique-store-main/src/app/theme.css#L604-L630), [theme.css](file:///home/antigravity/razakhan83/china-unique-store-main/src/app/theme.css#L646-L649), [theme.css](file:///home/antigravity/razakhan83/china-unique-store-main/src/app/theme.css#L678-L680)
- **What happens:** While scrolling down/up, `NavbarAutoHide` toggles `data-nav-hidden` on `<html>`. That triggers 8 CSS rules in `0vppcbrcokzjm.css`, including:
  - `html[data-nav-hidden=true] body:has(.navbar-shell){--toast-top:...}`
  - `html[data-nav-hidden=true] body:has(.products-page-bar){--toast-top:...}`
  - 6 descendant `:where([data-nav-hidden=true]) .in-data-[nav-hidden=true]:...` selectors.
  Because `--toast-top` is an **inherited custom property on `<body>`**, mutating it forces Chromium to recalculate style across the entire **3,281-node DOM**. The storefront stylesheet contains **103 `:has()` rules total** (10 targeting `:root`/`html`/`body`).
- **Controlled A/B Benchmark (verified in Chrome DevTools):**
  - **Control (`data-unrelated-test` attr on `<html>`, 1× CPU):** `0.3 ms` set / `0.0 ms` remove
  - **Actual `data-nav-hidden` toggle (1× CPU, 5-run avg):** **`21.3 ms` hide / `22.8 ms` show** (first toggle: **33.3 ms / 23.1 ms**) — **>70× slower**
  - **Actual `data-nav-hidden` toggle (4× CPU mobile):** **`316.2 ms` hide / `286.3 ms` show** (3-run avg: **219.1 ms / 230.6 ms**)
  - **After deleting the 8 `data-nav-hidden` rules in memory (4× CPU):** `showAvgMs` dropped from **`230.6 ms` → `0.0 ms`** (hide dropped `219.1 ms` → `92.1 ms`)
  - **Direct `nav.style.transform` mutation (4× CPU, 10 samples):** **`1.85 ms` avg** (`0.1–0.4 ms` steady state) — **>118× faster**
  - **On PDP (`/products/premium-item-1`, 4× CPU):** `125.2 ms` hide / `61.4 ms` show
- **Direction (no code changed):** Toggle a class/attribute directly on the 3–4 affected elements (`.navbar-shell`, mobile bottom nav, `.products-page-bar`, `[data-sonner-toaster]`) instead of `<html>` + inherited `--toast-top` on `<body>`. Replace `:root:has(.announcement-bar)` and `body:has(...)` with explicit server-rendered classes/data attributes.

---

### P0-2 · Desktop Product Cards Eagerly Download All 56 Hidden Hover Images
- **File:** [ProductCard.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/product/components/ProductCard.jsx#L107-L120)
- **What happens:** On desktop (`md:block`), every product card mounts a second `<Image>` inside the card's viewport box with `opacity-0 group-hover:opacity-100` and `loading="lazy"`. Because the element still intersects the viewport/layout box (`display: block`), Chromium **ignores `loading="lazy"` and eagerly fetches & decodes every hidden hover image**.
- **Verified proof:**
  - Desktop (`>= 768px`): `cardImgTags: 112`, **`hiddenOpacityZeroButLoadedCardImgs: 56`** (**100% of secondary hover images downloaded immediately**).
  - Mobile (`390×844`): `hiddenMobileCardImgsLoaded: 0` (CSS `hidden md:block` / `display: none` properly prevented mobile download).
- **Direction:** Only mount the secondary `<Image>` on `onPointerEnter` / `onFocus` (or preload into browser cache on hover), cutting desktop initial product-image requests and decoded bitmap memory by **50%**.

---

### P0-3 · `HeroSlider` Downloads All 3 Hero Slides Simultaneously
- **File:** [HeroSlider.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/home/components/HeroSlider.jsx#L57-L110) and [lines 214–234](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/home/components/HeroSlider.jsx#L214-L234)
- **What happens:** `isNearbySlide()` mounts slide `0`, slide `1`, **and slide `total - 1`** simultaneously. Every slide uses `position: absolute; inset: 0` right inside the above-the-fold hero box, so `loading="lazy"` does **not** defer slides `1` and `N-1`.
- **Verified proof:**
  - On cold load of `/`, network requests included `reqid=76` (`opengraph-image.png`), `reqid=103` (`og-image.png`), and `reqid=104` (`twitter-image.png`) — all 3 had `complete: true, naturalWidth: 1366`.
  - Also, `HeroSlider` emits `<link rel="preload" imageSrcSet={mobileOptimized} ...>` with only a single URL (no DPR-responsive srcset), and [StoreLogo.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/components/StoreLogo.jsx#L78-L86) also sets `fetchPriority="high"` on the logo, competing directly with the LCP hero image.
- **Direction:** On initial paint, only mount slide `0`. Mount/preload slide `1` after `load` / `requestIdleCallback` (or 1s before the first autoplay advance), and mount slide `N-1` only after user interaction. Remove `fetchPriority="high"` from `StoreLogo`.

---

### P0-4 · Excessive DOM Size (3,281–3,568 Nodes) Driven by 358 Inline SVGs
- **Files:** [ProductCardAddToCartButton.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/product/components/ProductCardAddToCartButton.jsx#L82), [ProductWishlistButton.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/product/components/ProductWishlistButton.jsx#L13-L27), [HomeTestimonialsCarousel.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/review/components/HomeTestimonialsCarousel.jsx#L46-L53), [SectionDoodleBackground.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/home/components/SectionDoodleBackground.jsx#L89-L108)
- **Verified breakdown from `.next/server/app/index.html` (816,103 bytes total):**
  - **358 inline `<svg>` elements = 187,656 bytes (23% of total HTML)**
  - **1,035 live SVG DOM nodes** (`339` `<svg>` + `696` descendants = **31.5% of the 3,281-node DOM**)
  - Top duplicated icons:
    - `65×` `lucide-shopping-cart` = **39.4 KB**
    - `56×` `lucide-heart` (filled, hidden at `opacity-0`!) = **29.3 KB**
    - `65×` `lucide-check` (hidden at `opacity-0`!) = **24.2 KB**
    - `56×` `lucide-heart` (outline) = **23.7 KB**
    - `38×` `lucide-star` = **23.6 KB**
    - `4×` `section-tint-pattern` = **8.6 KB**
  - **38 DOM elements per single `ProductCard` × 56 cards = 2,128 elements (65% of the DOM).**
  - DevTools `DOMSize` insight flagged **10 style recalculations > 40 ms totaling 883 ms** on 4× CPU (peaks: **166 ms**, **157 ms**) and **4 layout updates totaling 201 ms**.
- **Direction:**
  - Define one hidden SVG `<symbol>` sprite (cart, check, heart, star, badge-check) once and reference via `<use href="#icon-..." />`, or use a single `<Heart>` toggled via `fill-primary` CSS class.
  - Only mount `<Check>` icon when `isAdded === true`.
  - Render `SectionDoodleBackground` as a tiny cached CSS `background-image: url(...)` / data-URI tile instead of inline `<svg><defs><pattern>`.
  - **Expected win:** Cuts **~130–145 KB** raw HTML and **~700–1,000 DOM nodes** immediately.

---

### P0-5 · Heavy JS Bundles & RSC Serialization (`1.0–1.5 MB` Decoded JS on Storefront & Checkout)
- **Files:** [ProductCard.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/product/components/ProductCard.jsx#L1), [IntentLink.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/components/IntentLink.jsx#L1-L17), [src/app/(store)/layout.js](file:///home/antigravity/razakhan83/china-unique-store-main/src/app/(store)/layout.js#L1-L14), [Navbar.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/components/Navbar.jsx#L274-L276), [CheckoutClient.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/checkout/components/CheckoutClient.jsx#L1-L54)
- **Verified numbers:**
  - **Home `/`:** 25 initial chunks = **970 KB raw / 317.7 KB gz** → jumps to **44 chunks / 1,394.8 KB decoded** after prefetching.
  - **RSC Flight Payload on `/`:** **174,826 bytes across 70 inline `<script>` tags**, containing **65 full product JSON objects** (e.g., `"premium-item-1"` appears **87×** in HTML, **53×** in RSC because it repeats across sections and props).
  - **Why:** `ProductCard` is marked `'use client'` even though almost all of it (badge, title, rating, price, image) is static markup! Only `ProductCardAddToCartButton`, `ProductWishlistButton`, and `FlashSaleTimer` need client JS.
  - **Checkout `/checkout`:** Ships **29 chunks = 1,118 KB raw / 370.7 KB gz JS**, including the **53.3 KB Navbar/Marquee chunk (`2ks2d8rjvyh1a.js`)**, `floating-ui`, `next-auth`, and `WishlistContext`, even though `Navbar` and `ConditionalLayoutElements` literally return `null` on `/checkout`!
  - **Top Home JS chunks:**
    - `1jenw-5g7kugn.js`: **227.1 KB** (71.5 KB gz) — React/Next runtime
    - `3k3ggw_ukg0f-.js`: **131.3 KB** (36.1 KB gz) — Next router/framework
    - `2ks2d8rjvyh1a.js`: **53.3 KB** (18.5 KB gz) — Navbar, Marquee, next-nav
    - `2vpenrwlpaj9b.js`: **49.6 KB** (17.5 KB gz) — CartContext, WishlistContext, Search, Server Actions
    - `2lmmgbthdbkbi.js`: **41.6 KB** (13.0 KB gz) — Server Actions
    - `2y1wmmada1y-w.js`: **34.5 KB** (9.3 KB gz) — Sonner
    - `0z3grr41axil8.js`: **32.7 KB** (12.5 KB gz) — Accordion / IO / motion
    - `1gj4mhhknjhnp.js`: **31.5 KB** (8.9 KB gz) — next-auth
    - `1z32urlt853dh.js` + `02mwutymyz_p0.js`: **53.7 KB** (20.9 KB gz) — base-ui + lucide
- **Also:** Each `ProductCard` calls `useRouter()` **3 times** (twice inside `IntentLink` + once unconditionally inside `ProductCardAddToCartButton` even when `isOutOfStock` is `false`). With 56 cards on `/`, that's **168 `useRouter()` subscriptions**.
- **Direction:**
  1. Make `ProductCard` a **Server Component**; keep only ATC, Wishlist, and FlashSale timer as tiny client islands.
  2. Move `/checkout` into its own route group (outside `(store)/layout.js`) so it never downloads `Navbar`, `StoreShell`, `MobileBottomNav`, or `WishlistProvider`.
  3. Replace `IntentLink`'s `useRouter()` with plain `next/link` or a single delegated pointer listener on the grid/document. Change the out-of-stock button in `ProductCardAddToCartButton` to a `<Link>`.
  4. Replace `@base-ui/react` `<Accordion>` on `HomeFaqSection` with native `<details>`/`<summary>`.

---

### P0-6 · Every Single Order Immediately Expires All Storefront Product List Caches
- **Files:** [product-refresh.js](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/product/product-refresh.js#L10-L16), [order-inventory.js](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/order/order-inventory.js#L67-L72), [HomeSections.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/home/components/HomeSections.jsx#L14), [HomeTrendingProducts.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/home/components/HomeTrendingProducts.jsx#L103), [product-queries.js](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/product/product-queries.js#L270)
- **What happens:** Whenever an order adjusts inventory, `order-inventory.js` calls `refreshProduct(product)` which executes:
  ```js
  revalidateTag(productTags.lists, { expire: 0 });
  revalidateTag(productTags.all, everyPage ? { expire: 0 } : 'max');
  ```
  `productTags.lists` is attached to `HomeSections`, `HomeTrendingProducts`, `getStorefrontHomePage`, `getProductsList`, `getSearchSuggestions`, and `getStoreProductSlugs`. Passing `{ expire: 0 }` causes **immediate synchronous cache expiration** (making the next shopper wait for MongoDB) on **every order**, even when stock stays well above 0!
- **Direction:** Use stale-while-revalidate (`'max'`) on `productTags.lists` for normal orders; only use `{ expire: 0 }` on `productTags.detail(slug)` (and on `lists` only when a product transitions *to/from* Out of Stock).

---

### P1-7 · Duplicate RSC Prefetch Storm (82 Requests on Cold `/` Load)
- **Files:** [MobileBottomNav.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/components/MobileBottomNav.jsx#L78-L81), [Navbar.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/components/Navbar.jsx#L319-L395), [useIntentPrefetch.js](file:///home/antigravity/razakhan83/china-unique-store-main/src/hooks/useIntentPrefetch.js#L6-L13), [next.config.mjs](file:///home/antigravity/razakhan83/china-unique-store-main/next.config.mjs#L10)
- **Verified network trace (`reqid=108..154` on `/`):**
  - `/auth/signin?_rsc=...` fetched **4×** (`5CB68...` ×2, `gkQue...` ×2)
  - `/orders?_rsc=...` fetched **4×** (`5CB68...` ×2, `KFRpI...` ×2)
  - `/wishlist?_rsc=...` fetched **4×** (`5CB68...` ×2, `5hd09...` ×2)
  - `/contact-us?_rsc=...` fetched **4×** (`5CB68...` ×2, `MGDEe...` ×2)
  - `/categories?_rsc=...` fetched **4×** (`5CB68...` ×2, `KqDzt...` ×2)
  - `/products?_rsc=...` fetched **3×** (`5CB68...` ×2, `HJ-fm...` ×1)
  - `/?_rsc=...` (the **current page**) fetched **2×**
  - Prefetching those routes pulled in **19 extra JS chunks** (`+425 KB` decoded JS) immediately on load!
  - `MobileBottomNav` calls `router.prefetch('/orders')` and `router.prefetch('/auth/signin')` unconditionally **even on desktop** (`md:hidden`).
- **Direction:** Add `prefetch={false}` on non-primary nav links (and use `useIntentPrefetch` / pointerenter), gate `MobileBottomNav`'s prefetches to mobile viewports only, avoid prefetching the active `pathname`, and evaluate whether `partialPrefetching: true` is causing the duplicate flight segment fetches in Next.js `16.5.3`.

---

### P1-8 · Real-User Tracking Pixels & Pusher Hidden From Lighthouse (Degrades Real-User INP)
- **Files:** [TrackingScripts.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/analytics/components/TrackingScripts.jsx#L18-L55), [use-visitor-tracker.js](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/analytics/hooks/use-visitor-tracker.js#L20-L126)
- **What happens:**
  1. Both files explicitly detect `/Lighthouse|Google-InspectionTool|HeadlessChrome|PageSpeed/i` and `navigator.webdriver` to **skip loading Facebook Pixel, TikTok Pixel, `POST /api/geo`, `pusher-js`, `/api/pusher/auth`, and the persistent WebSocket**. Synthetic Lighthouse scores therefore **do not reflect real-user performance**.
  2. In real mobile browsers, `TrackingScripts` binds `{ passive: true, once: true }` to `['click', 'keydown', 'touchstart']`. On a shopper's **very first tap** (e.g., opening a product or cart), `touchstart` immediately triggers `setLoadScripts(true)`, re-rendering React and injecting `fbevents.js` + TikTok `events.js` **mid-interaction**, directly competing with real-user **INP**.
  3. **Memory/timer leak:** Both files call `window.requestIdleCallback(...)` without saving the returned ID or calling `window.cancelIdleCallback(id)` in cleanup. `use-visitor-tracker.js` also never disconnects the Pusher client on unmount.
- **Direction:** Schedule pixel injection *after* the interaction's paint (`requestIdleCallback` / `setTimeout(0)` after `click`, not synchronously on `touchstart`), cancel idle callbacks in cleanup, and test real-user CWV via field RUM (Vercel Speed Insights / `web-vitals`) rather than relying on bot-skipped synthetic runs.

---

### P1-9 · `AuthProvider` + `useSession()` Storm on Anonymous Shoppers
- **Files:** [AuthProvider.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/components/AuthProvider.jsx#L6-L34), [Navbar.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/components/Navbar.jsx#L157), [NavbarDesktopAccountControl.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/user/components/NavbarDesktopAccountControl.jsx#L23), [MobileBottomNav.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/components/MobileBottomNav.jsx#L66), [WishlistContext.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/product/providers/WishlistContext.jsx#L128)
- **What happens:**
  - `GET /api/auth/session` fired on **every** cold page load (verified: `reqid=107`, 26 ms local, 100–300 ms WAN), even for anonymous visitors with **no session cookie**.
  - When that response arrives, `SessionRelay` updates `AuthProvider` state with the new `session` object reference, re-rendering `NavbarContent` (the *entire* desktop + mobile nav), `NavbarDesktopAccountControl`, `MobileBottomNav`, `MobileMenuContent`, and `WishlistProvider`.
- **Direction:** Set a lightweight non-HttpOnly hint cookie on sign-in / clear on sign-out, or only call `useSession()` inside the tiny leaf labels (`OrdersNavLink`, `AccountButton`). Avoid fetching `/api/auth/session` when no auth hint cookie exists so 90%+ of anonymous shoppers make **zero** auth API requests.

---

### P1-10 · `WishlistContext` Double-Reads `localStorage` & Triggers 234 ms Heart-Toggle Latency
- **File:** [WishlistContext.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/product/providers/WishlistContext.jsx#L110-L228)
- **Verified code issues:**
  1. `createWishlistStore()` calls `readGuestWishlist()` (`localStorage.getItem` + `JSON.parse` on 2 keys) **synchronously during initial client render/hydration** (line 111).
  2. Then when `useSession()` resolves to `'unauthenticated'`, `useEffect` (lines 132–139) calls `readGuestWishlist()` **a second time** and calls `store.setState(guest)` with a **brand-new object reference** — notifying **every subscribed heart button on the entire page**.
  3. `useIsWishlisted` calls `state.ids.includes(itemId)` ($O(n)$ array scan) across all 56+ cards on every store update instead of a `Set` ($O(1)$).
  4. `useWishlistState` passes inline arrow closures to `useSyncExternalStore`.
  5. `toggleWishlist` depends on `isSignedIn`, so signing in/out replaces `WishlistContext.Provider`'s value object.
- **Verified mobile timing (4× CPU):** Clicking a product card heart button took **`234.3 ms`** to paint (exceeds the 200 ms INP "Good" limit).

---

### P1-11 · `CartContext` Double-Write + `ProductActions` 140 ms Artificial Delay + Blur Filter Animation
- **Files:** [CartContext.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/cart/providers/CartContext.jsx#L98-L124), [ProductActions.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/product/components/ProductActions.jsx#L95-L98), [ProductActions.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/product/components/ProductActions.jsx#L204-L208), [CartDrawer.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/cart/components/CartDrawer.jsx#L43)
- **Verified issues:**
  1. In `CartProvider`, mount effect reads `localStorage` and calls `setIsInitialized(true)`. Immediately after, the second `useEffect` calls `saveCart(cart)` — writing `JSON.stringify({ version: 2, items: [] })` **back to `localStorage` even when nothing changed**.
  2. In `ProductActions.jsx:204-208`, `handleAddToCart` runs an **artificial `140 ms` `setTimeout` sleep** (`Math.max(140 - elapsed, 0)`) holding the action lock!
  3. In `ProductActions.jsx:95, 98`, `AddToCartLabel` transitions CSS **`filter: blur(...)`**, forcing GPU rasterization per frame during the button morph (contradicting the repo's own comment in `theme.css:377`).
  4. `StoreDeferredChrome` mounts `CartDrawer` (including `Sheet`, `Sidebar`, `ScrollArea`, `@formkit/auto-animate`, and `useCartItems()`) as soon as `useIsPageInUse()` flips `true` — **even while the drawer is closed** — so every cart mutation re-renders the hidden drawer tree!
- **Verified mobile timing (4× CPU):** Add to Cart → paint: **`470.8 ms`** (cold), **`272.7 ms`** (warm 1st), **`114.0 ms`** (2nd), **`162.4 ms`** (PDP).

---

### P1-12 · `proxy.js` → `/api/store-path` → Full-Collection Regex Scans (22× Slower 404s)
- **Files:** [src/proxy.js](file:///home/antigravity/razakhan83/china-unique-store-main/src/proxy.js#L55-L87), [src/app/api/store-path/route.js](file:///home/antigravity/razakhan83/china-unique-store-main/src/app/api/store-path/route.js#L7-L21), [product-queries.js](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/product/product-queries.js#L496-L500)
- **Verified proof:**
  - `/products/premium-item-1` (valid): **TTFB `10.1 ms`**
  - `/products/does-not-exist-xyz` (404): **TTFB `220.4 ms`** (**21.8× slower**)
  - Direct `/api/store-path?type=product&slug=does-not-exist-abc`: **29.4 ms** on 64 local docs (scales linearly with catalog size & Atlas RTT).
- **Why:** For any slug not in the cached slug list, `proxy.js` makes an internal HTTP hop to `/api/store-path`, which calls `getProductBySlug()`, running up to **4 sequential DB queries** including **2 unindexed case-insensitive regex scans** (`slug` and `Name`). Random bot/scanner traffic hitting `/products/<junk>` can hammer MongoDB.
- **Also in `proxy.js:120`:** `getToken()` runs on public rate-limited APIs (`/api/reviews`, `/api/cart/sync`, `/api/tracking`, `/api/courier/track`, `/api/geo`) even though those routes don't check admin auth.

---

### P1-13 · Unbounded Category Query & Unindexed Search Regex
- **Files:** [home-queries.js](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/home/home-queries.js#L178-L185), [home-queries.js](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/home/home-queries.js#L394-L503), [product-queries.js](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/product/product-queries.js#L327-L336), [category-queries.js](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/category/category-queries.js#L68-L99), [settings-queries.js](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/settings/settings-queries.js#L33-L88)
- **What happens:**
  - `getProductsForHomeCategorySectionsRaw()` has **no `.limit()`** — fetches every product in all home category sections, runs `serializeProduct` + `toProductCardItem` on all of them, and deduplicates with $O(n^2)$ `.some()` loops before slicing to 8.
  - `getProductsList()` uses `new RegExp(escapeRegex(safeSearch), 'i')` (unanchored) — cannot use a MongoDB B-tree index; full collection scan on every search term.
  - `getStoreCategories()` and `getSettingsRaw()` fetch full documents (including admin-only `blurDataURL`, `whatsappTemplates`, `emailTemplates`, and full HTML `content` of all `customPages`) with no `.select()` projection.
  - `HomeTrendingProducts.jsx:105` fetches `limit: 24` products to display 9 (5 on mobile).

---

### P1-14 · `images: { unoptimized: true }` Disables Responsive `srcset`
- **Files:** [next.config.mjs](file:///home/antigravity/razakhan83/china-unique-store-main/next.config.mjs#L54-L62), [cloudinaryImage.js](file:///home/antigravity/razakhan83/china-unique-store-main/src/lib/cloudinaryImage.js#L11-L69), [HomeTrendingProducts.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/home/components/HomeTrendingProducts.jsx#L62)
- **What happens:** With `unoptimized: true`, Next.js **ignores every `sizes="..."` prop** and emits a single fixed Cloudinary URL (zero `srcset`):
  - `HomeTrendingProducts` lead card uses `productGalleryMain` (**960×960**) for a ~360–440 px slot!
  - `productGalleryMain` (**960×960**) is served to 360 px phones on PDP (>7× excess pixels at 1× DPR).
  - `productCard` (**320 px**) can look soft on 3× DPR phones (390 px 2-col = 540 physical px) and 2× DPR desktop (285 px = 570 physical px).
  - Format is hardcoded to `f_avif` rather than `f_auto`; AVIF software decoding on budget Android phones (key PK audience) can take noticeably longer CPU time than WebP.
- **Direction:** Keep Vercel Origin Transfer at **$0** by providing a **custom Cloudinary `loader` function** in `next.config.mjs` (or `<Image loader={cloudinaryLoader}>`) so Next.js generates true responsive `srcset` URLs directly from `res.cloudinary.com` with `f_auto,q_auto`.

---

### P1-15 · Full-Bleed SVG `<pattern>` + Multi-Layer CSS `mask-composite: intersect`
- **Files:** [SectionDoodleBackground.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/home/components/SectionDoodleBackground.jsx#L89-L108), [theme.css](file:///home/antigravity/razakhan83/china-unique-store-main/src/app/theme.css#L123-L147)
- **What happens:** Every alternate home section renders a full-viewport-width `<svg>` with `<pattern>` + 8 rotated `<use>` vector paths + `opacity: 0.10` + `mask-image: linear-gradient(...)` (and on mobile adds a second `radial-gradient` with **`mask-composite: intersect`**). Combined with `content-visibility: auto`, scrolling triggers expensive layer rasterization/compositing on mobile.
- **Measured scroll test (4× CPU mobile):** Scrolling down `/` in 240 px steps produced frame times `[6.5, 46.4, 202.3, 52, 158.7, 7.8, 110.6, 16.5, 143.6, 8.1] ms` (**avg 75.3 ms = 13.3 FPS**, **max 202.3 ms = 4.9 FPS**, **6/10 dropped frames**).
- **Direction:** Pre-encode the 11 category tile SVGs as static CSS `background-image` URLs (or tiny `/public/patterns/*.svg` files) with a simple gradient fade overlay instead of inline `<svg><pattern>` + `mask-composite: intersect`.

---

### P2-16 to P2-20 · Secondary Micro-Lags & Hygiene Wins
- **P2-16 · `useIsPageInUse` listener churn** ([useIsPageInUse.js](file:///home/antigravity/razakhan83/china-unique-store-main/src/hooks/useIsPageInUse.js#L16-L42)): Each caller registers 5 separate window listeners (`pointerdown`, `pointermove`, `touchmove`, `scroll`, `keydown`) and calls `clearTimeout`/`setTimeout` + `target.closest?.('header, nav')` on **every** `pointermove`/`scroll` event (60–120 Hz). Deduplicate into a single module-level listener and stop using `closest()` on `pointermove`.
- **P2-17 · `FlashSaleTimer` 1 Hz polling** ([FlashSaleTimer.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/product/components/FlashSaleTimer.jsx#L11-L44)): `FlashSaleCardBadge` and `FlashSaleCardPrice` subscribe to the 1-second `setInterval` and call `new Date(targetDate).getTime()` twice per card every second just to check a boolean expiry! Replace with a single `setTimeout` scheduled for the expiry timestamp (only the visible countdown text needs a 1s tick).
- **P2-18 · `content-visibility: auto` height mismatch & `ResizeObserver`** ([theme.css](file:///home/antigravity/razakhan83/china-unique-store-main/src/app/theme.css#L704-L734), [NavbarAutoHide.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/components/NavbarAutoHide.jsx#L73-L78)):
  - Verified desktop heights vs `contain-intrinsic-height`: `.home-product-section` is `auto 512px` vs actual **`534–624 px`** (+112 px/section); `#store-footer` is `auto 626px` vs actual **`730 px`** (+104 px). Update heights so the scrollbar doesn't jump during scrolling.
  - `NavbarAutoHide` reads `document.documentElement.scrollHeight` inside a `ResizeObserver(document.body)` (forced layout read) and depends on `[isLocked, pathname]`.
- **P2-19 · Uncached public APIs & unnecessary PDP permission check:**
  - Only the 3 feed routes set `Cache-Control` across all of `src/app/api/`. Public read routes (`/api/search-products`, `/api/categories`, `/api/settings`, `/api/home-page`, `/api/cover-photos`) emit **zero** `Cache-Control` headers.
  - [ProductReviewsClient.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/features/review/components/ProductReviewsClient.jsx#L42-L56) fires `GET /api/reviews/check-permission?productId=...` on every PDP visit even when the user is **unauthenticated** AND `localStorage.getItem('guest_orders')` is empty (verified in DevTools network list).
- **P2-20 · Assets, Logo, Dead Code & Dependencies:**
  - [Navbar.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/components/Navbar.jsx#L312) renders `<MobileSearchOverlay>` unconditionally on **desktop** as well as mobile.
  - [StoreLogo.jsx](file:///home/antigravity/razakhan83/china-unique-store-main/src/components/StoreLogo.jsx#L38) transforms the footer logo with `e_trim/`, producing a **different Cloudinary URL** than the header logo (extra download & transform).
  - [public/og image new .jpg](file:///home/antigravity/razakhan83/china-unique-store-main/public/og%20image%20new%20.jpg) (referenced in [layout.js](file:///home/antigravity/razakhan83/china-unique-store-main/src/app/layout.js#L73)) is **1.3 MB** — far over WhatsApp's ~300 KB OG preview cap.
  - Duplicate/unused files in `public/` (`Work time-amico.svg` / `work-time-amico.svg`, `Tablet login-bro.svg` / `tablet-login-bro.svg`, 16× `undraw_* (1).svg` / `(2).svg`).
  - Unused packages in `package.json`: `html2canvas` (**0** imports in `src/`) and `d3-scale` (**0** direct imports in `src/`, not a dependency of `react-simple-maps`).
  - `src/app/template.js` is an empty pass-through (`return children;`) — remove it so Next.js doesn't maintain an unnecessary Template boundary.
  - `text-rendering: optimizeLegibility` on `body` ([theme.css](file:///home/antigravity/razakhan83/china-unique-store-main/src/app/theme.css#L237)) adds minor kerning/ligature layout overhead across all text nodes.

---

## 4. What We Verified Is *NOT* a Problem (Do Not Waste Time Here)

To avoid chasing stale claims (including items from the older August 2026 audit in `PERFORMANCE_AUDIT_2026.md`):

- **`0cz1d0mv5g_q7.js` (110 KB polyfill chunk):** Verified **`polyfill0czLoadedInChrome: false`** — modern browsers do **not** download this `nomodule` chunk.
- **`preload` prop on `next/image`:** Verified **valid in Next.js `16.5.3`** (`node_modules/next/dist/shared/lib/get-img-props.d.ts:23` defines `preload?: boolean`).
- **Mobile secondary hover images:** Verified **`hiddenMobileCardImgsLoaded: 0`** (only desktop eagerly loads all 56).
- **Heavy export/chart libraries:** `exceljs`, `jspdf`, `jspdf-autotable`, `html-to-image`, `recharts`, and `sanitize-html` are **not** present in storefront client bundles or CSS (`0vppcbrcokzjm.css` has zero `admin-theme`/`recharts`/`dnd` rules).
- **Unused `res.cloudinary.com` preconnect warning:** That DevTools warning was caused strictly by our local test seed using local `/opengraph-image.png`; real production serves images from `res.cloudinary.com`, so **keep** the preconnect.
- **Duplicate SVG IDs:** Verified `duplicateSvgIds: []` in our seeded home page.
- **`ProductReviewsClient` double-fetch:** Verified line 90 guards on `status === 'loading'`, so it fires **once** per PDP load (not twice) — the bug is firing it for empty anonymous guests.

---

## 5. Recommended Execution Roadmap (Highest ROI First)

1. **Wave 1 — Instant 10× Scroll & INP Feel (1–2 hours):**
   - Replace `html[data-nav-hidden]` + `body:has()` `--toast-top` with direct class toggles on the 3–4 elements → **316 ms → < 2 ms** scroll freezes.
   - Remove the 140 ms fake delay and `blur-xs` transition in `ProductActions.jsx`.
   - Fix `HeroSlider` to mount only slide `0` initially, and remove `fetchPriority="high"` from `StoreLogo`.
   - Defer mounting `ProductCard` secondary hover `<Image>` until `onPointerEnter` / `onFocus`.
   - Gate `ProductReviewsClient` permission fetch when guest has no `guest_orders`.
2. **Wave 2 — Slash DOM, HTML & JS by 50–70% (half day):**
   - Replace repeated inline `<svg>` icons (`cart`, `check`, `heart`, `star`) with a shared SVG `<symbol>` sprite (or single `<Heart>`) → cuts **~130 KB HTML** and **~700–1,000 DOM nodes**.
   - Move `SectionDoodleBackground` to cached CSS `background-image` tiles without `mask-composite: intersect`.
   - Convert `ProductCard` to a Server Component + remove 3× `useRouter()` per card.
   - Move `/checkout` outside `(store)/layout.js` (saves **~53 KB+** Navbar/Wishlist JS on checkout).
   - Gate `MobileSearchOverlay` to mobile and `MobileBottomNav` prefetches to mobile; fix duplicate RSC prefetches.
3. **Wave 3 — Real-User Speed, Caching & Media (half day):**
   - Change `product-refresh.js` to stale-while-revalidate (`'max'`) for `productTags.lists` on orders.
   - Add a custom Cloudinary `loader` in `next.config.mjs` (keeps Vercel Image cost **$0** while restoring full responsive `srcset` + `f_auto,q_auto`).
   - Add auth-hint cookie to skip `/api/auth/session` for anonymous guests; fix `WishlistContext` double-read & `Set` lookup; fix `CartContext` initial empty write; gate `CartDrawer` mount behind `isCartOpen` (keep chunk preload on idle).
   - Add `Cache-Control: s-maxage=..., stale-while-revalidate=...` to public read APIs, add `.limit()` to `getProductsForHomeCategorySectionsRaw`, add text/Atlas Search index for search, and eliminate unindexed regex fallbacks in `getProductBySlug`.
   - Shift `TrackingScripts` pixel injection to idle after first click/paint (not mid-`touchstart`) and cancel idle callbacks cleanly.
   - Re-profile with Chrome DevTools 4× CPU + Slow 4G after each wave and verify in field RUM.

---

## 6. Next.js 16.5 AI-Agent Tooling Audit (`next analyze`, `/_next/mcp`, React 19 Introspection)

Following [Next.js's AI Coding Agents guide](https://nextjs.org/docs/app/guides/ai-agents) and the bundled `node_modules/next/dist/docs/` (`16.5.3`), I ran three additional diagnostic passes (**still read-only — zero repo files modified**):

1. **Turbopack Bundle Analyzer** (`npx next analyze --output --snapshot audit --experimental-app-only` → `next analyze export`, 356,403 JSONL records across 135 routes)
2. **Next.js Built-in MCP Server** (`http://127.0.0.1:3001/_next/mcp`: `get_compilation_issues`, `get_errors`, `get_page_metadata`, `get_logs`)
3. **Live React 19 Fiber Introspection** (component count, Suspense boundaries, control idle tick vs real user actions)

### 6.1 Exact Turbopack Package Breakdown (All Static JS Chunks incl. Async)

| Package / Area | Home `/` | Catalog `/products` | PDP `/products/[id]` | Checkout `/checkout` |
|---|---:|---:|---:|---:|
| **TOTAL (raw / gz)** | **1,431.6 KB / 604.2 KB gz** | **1,533.4 KB / 653.2 KB gz** | **1,494.4 KB / 631.3 KB gz** | **1,506.1 KB / 633.6 KB gz** |
| `next` | 244.3 KB gz (628.2 KB) | 244.3 KB gz (628.2 KB) | 244.3 KB gz (628.3 KB) | 241.8 KB gz (623.4 KB) |
| **`@base-ui/react`** | **136.8 KB gz (273.3 KB)** | **167.1 KB gz (331.5 KB)** | **140.6 KB gz (280.0 KB)** | **159.6 KB gz (320.7 KB)** |
| `@base-ui/utils` + `@floating-ui/*` | **21.9 KB gz (42.2 KB)** | 14.8 KB gz (utils only) | 13.2 KB gz (utils only) | 13.6 KB gz (utils only) |
| `app:components/ui` | 31.6 KB gz (84.7 KB) | 37.3 KB gz (101.1 KB) | 37.2 KB gz (98.5 KB) | 35.5 KB gz (97.3 KB) |
| **`pusher-js`** (hidden from Lighthouse!) | **17.2 KB gz (58.3 KB)** | 17.2 KB gz (58.3 KB) | 17.2 KB gz (58.3 KB) | 17.2 KB gz (58.3 KB) |
| `lucide-react` | 16.5 KB gz (25.5 KB) | 19.0 KB gz (29.5 KB) | 18.9 KB gz (29.1 KB) | 16.3 KB gz (25.4 KB) |
| `sonner` | 9.2 KB gz (34.5 KB) | 9.2 KB gz (34.5 KB) | 9.2 KB gz (34.5 KB) | 9.2 KB gz (34.5 KB) |
| `tailwind-merge` | 8.9 KB gz (29.6 KB) | 8.9 KB gz (29.6 KB) | 8.9 KB gz (29.6 KB) | 8.9 KB gz (29.6 KB) |
| `next-auth` | 6.9 KB gz (19.6 KB) | 6.9 KB gz (19.6 KB) | 6.9 KB gz (19.6 KB) | 6.9 KB gz (19.6 KB) |
| `@formkit/auto-animate` | **5.8 KB gz (14.4 KB)** | 5.8 KB gz (14.4 KB) | 5.8 KB gz (14.4 KB) | — |

### 6.2 New High-Impact Finding: `@base-ui/react` Submodule Sprawl (`158.7 KB gz` on `/`)
Every storefront route graph pulls in a huge slice of `@base-ui/react` — **`273–332 KB raw` (`137–167 KB gz`)** — because small storefront widgets each import a separate primitive:
- `src/components/NavbarCategoriesMenu.jsx` + `NavbarAccountMenu.jsx` → `@base-ui/react/menu` (**15.2 KB gz / 30.7 KB raw**)
- `src/features/user/components/MobileAccountDrawer.jsx` → `@base-ui/react/drawer` (**8.0 KB gz / 16.4 KB raw**)
- `src/features/cart/components/CartDrawer.jsx` → `@base-ui/react/scroll-area` (**5.6 KB gz / 10.6 KB raw**) + **`@formkit/auto-animate` (5.8 KB gz / 14.4 KB raw)**
- `src/components/MobileMenuContent.jsx` → `@base-ui/react/tabs` (**3.6 KB gz / 6.6 KB raw**)
- `src/features/user/components/LogoutDialog.jsx` → `@base-ui/react/alert-dialog` + `@base-ui/react/dialog` (**11.0 KB gz / 18.0 KB raw**)
- Shared `@base-ui/react/utils` (**46.6 KB gz / 100.9 KB raw**) + `internals` (**35.3 KB gz / 70.9 KB raw**)

*(Quick wins: use native CSS `overflow-y-auto` instead of `ScrollArea` in `CartDrawer`, CSS transitions instead of `@formkit/auto-animate`, native `<details>`/`<summary>` in `HomeFaqSection`, and simple state-toggled buttons instead of `@base-ui/react/tabs` in `MobileMenuContent`.)*

### 6.3 New High-Impact Finding: **`~131.3 KB` Raw Cross-Chunk Module Duplication on `/`**
Turbopack's chunk splitting duplicates identical modules across 2–5 separate client chunks on every storefront route:
- `CompositeListModel.mjs` (`@base-ui/react`) — **5 chunks (16.7 KB)** on `/`, `/products`, `/products/[id]`, `/checkout`
- `get-img-props.js` (`next`) — **3 chunks (12.5 KB)**
- `hoverIntent.mjs` — **2 chunks (12.0 KB)**; `useListNavigation.mjs` — **2–3 chunks (11.8–17.7 KB)**
- `listIndex.mjs` — **3–4 chunks (10.1–13.6 KB)**
- `next/dist/client/app-dir/link.js` — **3 chunks (10.1 KB)**; `image-component.js` — **3 chunks (9.2 KB)**
- `src/components/ui/sheet.jsx` — **2–3 chunks (9.7–14.5 KB)**
- `src/components/ui/empty.jsx` — **3–4 chunks (7.6–10.2 KB)**
- `src/features/product/components/ProductCard.jsx` — **2 chunks (16.2 KB)** on `/products` and `/products/[id]`
- `src/components/ui/field.jsx` — **2 chunks (12.1 KB)** on `/products/[id]` and `/checkout`
- `src/features/cart/components/CartLineItem.jsx` — **2 chunks (10.2 KB)** on `/checkout`

*(Reducing unnecessary dynamic boundary fragmentation across `Navbar`/`CartDrawer`/`MobileMenu` and trimming `@base-ui/react` primitives shrinks both chunk count and duplicated bytes.)*

### 6.4 `/_next/mcp` Runtime Verification
- **`get_compilation_issues`:** **`{"issues":[]}`** — zero resolve, module, or transform issues across all 135 routes.
- **`get_errors`:** **`configErrors: []`, `sessionErrors: []`** — zero config, runtime, or browser console errors.
- **`get_page_metadata` on `/`:** **Verified `src/app/template.js` IS actively registered in the live route segment graph** (`{"path":"app/template.js","type":"template"}`), confirming the empty pass-through `return children;` file adds a needless Template boundary around every route.
- **`next-development.log`:** Confirmed `Cache Components`, `Partial Prefetching`, and `turbopackRustReactCompiler` are active with zero warnings.
- **Note on `Request Insights` & `agent-browser`:** `experimental.requestInsights` is not enabled in `next.config.mjs` (kept untouched for read-only audit), and `agent-browser` is not installed on this VM — enabling `experimental.requestInsights: true` locally is recommended when implementing fixes to trace server `generateMetadata`/RSC spans via `next experimental-request-insights`.

### 6.5 Live React 19 Fiber Re-Render Introspection (Home `/`)
Total mounted user/framework component fibers: **1,447** · Suspense boundaries: **17** · Memoized fibers (React Compiler / `memo`): **56**.

| Scenario | Fibers Touched | Total `actualDuration` | Key Verified Findings |
|---|---:|---:|---|
| **Control (`200 ms` idle — zero input)** | **157** | — | **24× `FlashSaleTimer` tick every 1,000 ms**, propagating bailout work up through `24× ProductCard`, `24× ProductWishlistButton`, `24× IntentLink`, `7× HomeProductSlider`, and root providers **even while off-screen**. |
| **Click `Add to cart` (1st card)** | **68** | 211.4 ms | `CartProvider` (`8.8 ms`), `MobileNavButton` (×5), `Button` (×6), `Toaster` (×2). *(Note: `HeroSlider` autoplay coincided during the window.)* |
| **Click `Wishlist heart` (1st card)** | **59** | 221.2 ms | `ProductWishlistButton` (×3), `WishlistHeart` (×3), `Heart` (×7) — **only** the 3 duplicate cards for that product updated (good!), while **Sonner `Toaster` (×2, `6.8 ms`) + `Toast` (×2, `2.4 ms`)** dominated render time. |
| **Click `#nav-cart-button` (Open Drawer)** | **81** | **444.9 ms** | `CartUiContext` cascaded into `Navbar` → `NavbarContent` (`2.8 ms`) → `AnnouncementBar` → `NavbarMenuButton` → **`Button` (×17!)** → **`MobileNavButton` (×5!)**. |

**Takeaway:** React Compiler + `WishlistContext`'s external store already prevented unrelated product cards from re-rendering on wishlist toggles — the real remaining React CPU waste is:
1. **24× `FlashSaleTimer` waking React every 1 second** (even off-screen or scrolled away!) — pause off-screen timers with `IntersectionObserver` or render a single page-level ticker only for *visible* countdowns.
2. **Cart drawer open/close re-rendering `NavbarContent` + 17 `<Button>`s + 5 `<MobileNavButton>`s** — move `NavbarAutoHide` lock reading out of `NavbarContent` and narrow `CartUiContext` subscriptions (`isCartOpen` vs `isSidebarOpen` vs `activeCategory`).
3. **Removing empty `src/app/template.js`** and **slimming `@base-ui/react` + duplicated chunks** (Section 6.2 & 6.3).

### 6.6 Additional Next.js 16.5 Check: `after()` & `partialPrefetching`
- **Verified good:** `order-actions.js` already uses Next.js `after()` for order emails, CAPI purchase tracking, profile update, notification, and abandoned-cart cleanup — so checkout responses aren't blocked by emails.
- **Prefetch config tip:** Per `node_modules/next/dist/docs/app/api-reference/config/next-config-js/partialPrefetching.md` and `prefetchInlining.md`, `partialPrefetching: true` (already enabled) is supposed to fetch **one reusable App Shell per route**. The duplicate `_rsc=...` requests observed in Section 2 (`#7`) are likely exacerbated by `IntentLink`'s `router.prefetch(href, { kind: 'full' })` firing alongside default `<Link>` App Shell prefetches — audit `IntentLink` vs `prefetch={false}` using `experimental.requestInsights: true` during implementation.

---

## 7. Request Insights & Official `agent-browser` React Introspection

Using the remaining tools from the Next.js AI Agents guide — **temporarily** enabling `experimental.requestInsights: true` (reverted cleanly after capture; `git status` clean) and running **`agent-browser 0.45.1 --enable react-devtools`** — revealed three more high-value, verified findings:

### 7.1 Request Insights Server Timelines (`next experimental-request-insights`)

| Route / Request | Cold Dev | Warm Dev | Key Verified Span / Bottleneck |
|---|---:|---:|---|
| `/` (Home) | 4,145 ms | **823–987 ms** | **`AppRender.waitShellReady: 548 ms`** (66.6% of total) — RI explicitly warns: *"Shell readiness dominates this request."* |
| `/products` | 774 ms | **490 ms** | **`generateMetadata: 151 ms`** + **`AppRender.waitShellReady: 132 ms`** |
| `/products?search=kitchen` | 356 ms | **375 ms** | Dynamic catalog render + unindexed search regex |
| `/products/premium-item-1` | 6,369 ms | **713 ms** | `middleware GET`: `1.1 ms` · **`AppRender.waitShellReady: 271 ms`** · 5 sequential `renderToReadableStream` passes |
| `/products/does-not-exist-xyz` (404) | 1,398 ms | **125 ms** | **RI flagged:** `fetch 25 ms skip (auto no cache) GET http://localhost:3001/api/store-path?query=redacted` |
| `/api/store-path/products` | 257 ms | — | Called by `proxy.js` on cold start |
| `/api/auth/session` (anonymous guest!) | **2,333 ms** | **43.5 ms** | Unnecessary session check for visitors with no session cookie |
| `/checkout` | 656 ms | **235 ms** | Shares `(store)/layout.js` shell |
| `/categories` | 333 ms | **204 ms** | Warm server render |

### 7.2 `agent-browser react suspense` — **9 Dynamic Holes Out of 17 Boundaries on `/`**

| Boundary | Status | Primary Blocker | Why It Happens |
|---|---|---|---|
| `ConditionalLayoutElements` (×2) | **Dynamic hole** | `usePathname()` (SSR) | Only exists to hide footer/checkout chrome on `/checkout` |
| `Navbar` | **Dynamic hole** | `usePathname()` (SSR) | Active nav link + `return null` on `/checkout` |
| `LayoutWrapper` | **Dynamic hole** | `usePathname()` (SSR) | `ProductPageScrollReset` lives in global layout |
| `RootLayout` | **Dynamic hole** | `usePathname()` (SSR) | `VisitorTracker` lives in root layout |
| `NavbarSearchPanel` | **Dynamic hole** | `useSearchParams()` (SSR) | Reading `?q=` in search input |
| `NavbarContent` | **Dynamic hole** | `lazy()` | Lazy `NavbarCategoriesMenu` |
| `LoadableComponent` (×2) | **Dynamic hole** | `lazy()` | Dynamic imports |

> **Architectural root cause:** Moving `/checkout` into its own route group outside `(store)/layout.js` eliminates `ConditionalLayoutElements` and removes `usePathname()` gating from `Navbar`, collapsing multiple layout-wide dynamic Suspense holes at once (plus cutting `/checkout` JS!).

### 7.3 Official `agent-browser react renders` Profiles (Home `/`)

> *Note: In React dev mode, fiber counts reflect StrictMode/dev tracking; durations and relative component costs pinpoint the exact culprits.*

| Recorded Session | Summary | Verified Top Culprits & Exact Cost |
|---|---|---|
| **Idle Control (4.14 s, ZERO input)** | **113 re-renders**, min **30 FPS** | **`FlashSaleTimer`: 96 re-renders (`96/96` DOM mutations, `7.0 ms`)** running continuously even off-screen; `HeroSlider`: re-rendered `Button` (×4, new `onClick` fn), `SlideFrame` (×3), `LinkComponent` (×3), `HeroSlideImage` (×3). |
| **Click `Add to cart` (4.05 s)** | **381 renders** (3 mounts + 378 re-renders), **min 20 FPS** (1 drop <30 FPS) | **Confirmed closed `CartDrawer` re-renders!** `CartDrawer` (`2.7 ms`) + `Sheet` (`1.1 ms`) + `DialogRoot` (`1.0 ms`) re-rendered while hidden; `Toast` (`5.7 ms`), `ProductCardAddToCartButton` (`4.8 ms`), `CartCheckIcon` (`3.8 ms`), `CartProvider` (`4.7 ms`). |
| **Open Cart Drawer (4.4 s)** | **180 renders** (45 mounts + 135 re-renders), **min 12 FPS** (1 drop <30 FPS) | **`ScrollArea` family (`ScrollAreaRoot` + `ScrollArea` + `ScrollAreaViewport` + `ScrollBar` + `ScrollAreaScrollbar` + `ScrollAreaCorner`): `38.4 ms` combined** (vs ~0 ms native `overflow-y-auto`!). Plus `FloatingPortal` (`29.1 ms`), `PortalContent` (`25.7 ms`), `DialogPopup` (`25.6 ms`), `FloatingFocusManager` (`23.5 ms`), `Sidebar` (`16.9 ms`), `Button` (`16.3 ms`, 14 mounts). **`FlashSaleTimer` kept mutating DOM 96× (`12.3 ms`) *behind* the open drawer.** |

**Immediate high-ROI additions to Wave 1/2 from Section 7:**
1. Replace `@base-ui/react` `ScrollArea` in `CartDrawer.jsx` with a native CSS `overflow-y-auto` div (saves **`~38 ms`** on drawer open + **`5.6 KB gz`** JS).
2. Gate mounting `CartDrawer`'s body strictly behind `isCartOpen` (keep only `loadCartDrawer()` chunk preload on idle) so `addToCart` stops re-rendering the hidden `CartDrawer`/`Sheet`/`DialogRoot`.
3. Pause `FlashSaleTimer` when off-screen (via `IntersectionObserver`) or when a modal/drawer is open, cutting **96 DOM mutations per 4 seconds** on idle pages.
4. Move `ProductPageScrollReset` into `products/[id]/layout.js` (or page) and move `/checkout` out of `(store)/layout.js` to collapse **4+ layout-wide dynamic Suspense holes**.
5. Memoize `HeroSlider`'s button handlers and note `/products` `generateMetadata` spent **151 ms** during warm dev render — inspect/cache metadata lookups alongside catalog queries.



---

## 8. Implemented Fixes & Verified Before/After Benchmarks

All approved performance optimizations have been implemented in the local working tree (`/home/antigravity/razakhan83/china-unique-store-main`, 42 files changed: `+596 / -354`), built with zero errors (`192/192` static/PPR routes in `13.8s`), analyzed with `next analyze --snapshot after`, and re-profiled against the identical seeded MongoDB dataset (`8 categories, 64 products, 10 sections, 8 reviews, 40 orders`) in Chrome DevTools MCP and `agent-browser --enable react-devtools`.

> [!NOTE]
> Nothing has been committed or pushed to GitHub. All changes remain ready in the working tree for review (`git status` / `git diff`).

### 8.1 Verified Before vs. After Performance Table

| Metric | Before (Baseline) | After (Verified) | Improvement |
|---|---|---|---|
| **Mobile 4× CPU Slow 4G — LCP (`/`)** | `2,068 ms` | **`1,482 ms`** | **−586 ms (−28.3%)** |
| **Mobile 4× CPU Slow 4G — Render Delay (`/`)** | `1,502 ms` | **`151 ms`** | **10.0× lower** |
| **Mobile 4× CPU Slow 4G — CLS (`/`)** | `0.00` | **`0.00`** | Kept perfect |
| **Mobile 4× CPU — ForcedReflow Insight** | Flagged (`88 ms` desktop) | **Gone on mobile** (`33 ms` desktop unattributed) | Eliminated on mobile |
| **Mobile 4× CPU — Layout Updates (>40 ms)** | 4 updates / `201 ms` | **1 update / `42 ms`** | **−79% time** |
| **Mobile 4× CPU — Style Recalcs (>40 ms)** | 10 recalcs / `883 ms` (peak `166 ms`) | **8 recalcs / `526 ms` (peak `121 ms`)** | **−40% time** |
| **Desktop 1× CPU — `data-nav-hidden` Toggle (Hide / Show avg)** | `21.30 ms` / `22.82 ms` (peak `33.3 ms`) | **`1.04 ms` / `0.86 ms`** | **20.5× / 26.5× faster** |
| **Mobile 4× CPU — `data-nav-hidden` Toggle (Hide / Show avg)** | `219.1 ms` / `230.6 ms` (peak `316.2 ms`) | **`17.6 ms` / `11.17 ms`** | **12.4× / 20.6× faster** |
| **PDP Mobile 4× CPU — `data-nav-hidden` Toggle (Hide / Show)** | `125.2 ms` / `61.4 ms` | **`6.3 ms` / `3.7 ms`** | **19.9× / 16.6× faster** |
| **Mobile 4× CPU — Scroll (240 px × 10) Max / Avg Frame** | `202.3 ms` (`4.9 FPS`) / `75.3 ms` (`13.3 FPS`) | **`42.2 ms` (`23.7 FPS`) / `22.2 ms` (`45.0 FPS`)** | **4.8× / 3.4× smoother** |
| **Mobile 4× CPU — Scroll Dropped Frames (>33.4 ms)** | `6 / 10` | **`1 / 10`** | **−83% dropped** |
| **Mobile 4× CPU — Wishlist Heart Click** | `234.3 ms` | **`163.1 ms`** | **−30.4% faster** |
| **Mobile 4× CPU — Add to Cart (1st / cold)** | `470.8 ms` | **`184.3 ms`** | **2.55× faster** |
| **Desktop Hidden Hover Card Images Eagerly Loaded** | `56 / 56` | **`0 / 56`** | **−100%** |
| **Hero Initial SSR `<img>` / `<picture>` Count** | `3 / 3` | **`1 / 1`** | **−67%** |
| **Home `/` Live DOM Nodes (trace peak)** | `3,281` (`3,568`) | **`2,764` (`2,667`)** | **−517 to −901 nodes** |
| **Home `/` SVG DOM Nodes** | `1,035` | **`661`** | **−374 nodes (−36.1%)** |
| **Home `/` Inline `<svg>` Count / Bytes** | `358` / `183.3 KB` | **`227` / `117.7 KB`** | **−131 SVGs (−65.6 KB)** |
| **Home `/` `<img>` Tags in HTML** | `148` | **`90`** | **−58 tags (−39.2%)** |
| **Home `/` HTML Size (raw / gz)** | `797.0 KB` / `55.2 KB` | **`769.9 KB` / `53.9 KB`** | **−27.1 KB raw** |
| **Home `/` Network Resources (desktop load)** | `82` | **`65`** | **−17 requests** |
| **CSS `:has()` Selector Count** | `103` | **`95`** | **−8 rules (removed root nav-hidden rules)** |
| **404 TTFB (`/products/does-not-exist-xyz`)** | `220.4 ms` | **`33.0 ms`** | **6.7× faster** |
| **`/products` Total Server Response Time** | `741 ms` | **`149.1 ms`** | **5.0× faster** |
| **Anonymous PDP Review Permission Fetches** | `1` | **`0`** | **−100%** |
| **`Cache-Control` on `/api/categories`, `/api/search-products?suggest=1`, `/api/settings`** | None | **`public, s-maxage=300, stale-while-revalidate=3600`** | Edge-cacheable |
| **`agent-browser` Suspense Boundaries / Dynamic Holes (`/`)** | `17` / **`9` dynamic** | **`12` / `5` dynamic** | **−4 dynamic holes** |
| **`agent-browser` Add-to-Cart Total Renders (4–5 s)** | `381` | **`29`** | **13.1× fewer renders** |
| **`agent-browser` Open Cart Drawer Total / Re-renders** | `180` / `135` | **`84` / `37`** | **2.1× total / 3.6× fewer re-renders** |
| **`ScrollArea` Render Cost on Cart Drawer Open** | `38.4 ms` | **`0 ms` (removed)** | **−100%** |
| **`FlashSaleTimer` Idle/Drawer Re-renders (off-screen)** | `96` re-renders / 4 s (`7.0–12.3 ms`) | **`0` re-renders** | **−100%** |
| **Console Errors (`/`, PDP, `/checkout`)** | `0` | **`0`** | Clean |

### 8.2 Initial JS Chunk Reductions Per Route

| Route | Before (chunks / raw / gz) | After (chunks / raw / gz) | Savings (raw / gz) |
|---|---|---|---|
| `/` | `25` / `970.0 KB` / `317.7 KB` | **`21` / `897.2 KB` / `290.2 KB`** | **−72.8 KB / −27.5 KB** (−4 chunks) |
| `/products` | `29` / `1,121.0 KB` / `371.2 KB` | **`22` / `962.3 KB` / `312.0 KB`** | **−158.7 KB / −59.2 KB** (−7 chunks) |
| `/checkout` | `29` / `1,118.0 KB` / `370.7 KB` | **`23` / `990.9 KB` / `324.5 KB`** | **−127.1 KB / −46.2 KB** (−6 chunks) |
| `/products/premium-item-1` | `27` / `1,079.0 KB` / `355.1 KB` | **`23` / `1,009.1 KB` / `329.1 KB`** | **−69.9 KB / −26.0 KB** (−4 chunks) |
| `/cart` | `23` / `913.0 KB` / `295.8 KB` | **`20` / `880.5 KB` / `283.2 KB`** | **−32.5 KB / −12.6 KB** (−3 chunks) |
| `/categories` | `23` / `901.0 KB` / `291.2 KB` | **`20` / `868.7 KB` / `278.5 KB`** | **−32.3 KB / −12.7 KB** (−3 chunks) |

Bundle chunk grep verification:
- `auto-animate` chunks in production build: **`0`**
- `data-tabs` (`@base-ui/react/tabs`) chunks in production build: **`0`**

### 8.3 Summary of Every Implemented File Change (Before → After)

| Area | Files Modified / Moved | Change |
|---|---|---|
| **Scroll Freeze Fix (P0-1)** | `NavbarAutoHide.jsx`, `theme.css`, `Navbar.jsx`, `MobileBottomNav.jsx`, `ProductsPageHeaderClient.jsx`, `ProductActions.jsx` | Moved `data-nav-hidden` off `<html>` onto only the fixed bars + toaster; exported `isNavCurrentlyHidden()` so dynamically mounted sticky PDP bar inherits state; removed root `body:has()` rules. |
| **Product Card & Hover Images (P0-2, P0-4)** | `ProductCard.jsx`, `ProductWishlistButton.jsx`, `ProductCardAddToCartButton.jsx` | Secondary hover `<Image>` mounts only after `onPointerEnter`/`onFocus`; dual overlapping `<Heart>` SVGs merged into 1; out-of-stock button converted from `useRouter().push()` to `<Link prefetch={false}>`. |
| **Hero Slider & Logo Preload (P0-3)** | `HeroSlider.jsx`, `StoreLogo.jsx` | `isNearbySlide` mounts only slide 0 before interaction/autoplay (`hasInteracted`); removed eager high-priority logo preload. |
| **Doodle Background SVGs (P0-4, P1-15)** | `SectionDoodleBackground.jsx` | Replaced inline `<svg><defs><pattern>` + `<use>` trees with a cached CSS `mask-image: url("data:image/svg+xml,...")` tile inside `.section-tint-pattern` (exact visual fidelity verified via mobile screenshot). |
| **Bundle & UI Primitives (P0-5, §6.2)** | `HomeFaqSection.jsx`, `MobileMenuContent.jsx`, `CartDrawer.jsx`, `package.json`, `package-lock.json` | Replaced home FAQ `@base-ui/react/accordion` with native `<details>`/`<summary>`; replaced `MobileMenuContent` `@base-ui/react/tabs` with state-driven ARIA tabs; removed `@base-ui/react` `ScrollArea` and `@formkit/auto-animate` from `CartDrawer`; uninstalled unused `html2canvas` & `d3-scale`. |
| **Timers & Re-renders (§7.3)** | `FlashSaleTimer.jsx`, `StoreDeferredChrome.jsx`, `CartCheckIcon.jsx` | Switched `useFlashSaleActive` to a single expiry `setTimeout`; paused `FlashSaleTimer` clock on `document.hidden`; defaulted `isVisible` to `false` with callback-ref `IntersectionObserver` so off-screen & `content-visibility: auto`-skipped timers do 0 ticks; lazy-mounted `CartDrawer` only after open; removed blur filter transitions in `CartCheckIcon` and `AddToCartLabel`. |
| **Checkout Route Group & Suspense Holes (§7.2)** | Moved `src/app/(store)/(checkout-shell)` → `src/app/(checkout-shell)`, added `src/app/(checkout-shell)/layout.js`, updated `LayoutWrapper.jsx`, `Navbar.jsx`, `src/app/(store)/(shop)/products/[id]/page.jsx`, deleted `src/app/template.js` | Isolated `/checkout` from `StoreShell`/`Navbar`/`Footer`/`WishlistProvider`/`StoreDeferredChrome`; removed `ConditionalLayoutElements` wrappers; moved `ProductPageScrollReset` into `products/[id]`; deleted empty pass-through `template.js`. |
| **Cache, Queries & API Headers (P0-6, P1-12, P1-13)** | `product-refresh.js`, `product-queries.js`, `api/store-path/route.js`, `home-queries.js`, `api/categories/route.js`, `api/search-products/route.js`, `api/settings/route.js`, `api/home-page/route.js`, `api/cover-photos/route.js`, `HomeTrendingProducts.jsx`, `cloudinaryImage.js` | Switched `productTags.lists` invalidation to SWR (`'max'`) for routine updates; added indexed `productSlugExists()` for `/api/store-path`; bounded home category queries and replaced O(n²) `.some()` dedup loops with `Set`s; added `Cache-Control` headers on public API routes; reduced trending query limit `24 → 12` and added `560×560` `productLead` preset. |
| **Client Contexts, Tracking & Network (P1-8, P1-10, P1-11, P2)** | `WishlistContext.jsx`, `CartContext.jsx`, `ProductActions.jsx`, `ProductReviewsClient.jsx`, `TrackingScripts.jsx`, `use-visitor-tracker.js`, `useIsPageInUse.js`, `MobileBottomNav.jsx`, `Navbar.jsx`, `theme.css` | O(1) `Set` lookup & removed redundant guest read in `WishlistContext`; skipped initial `localStorage.setItem` in `CartContext`; removed artificial `140 ms` delay in `ProductActions`; skipped review permission fetch for empty guests; fixed `cancelIdleCallback` cleanup and deferred pixel injection past interaction frame; deduplicated `useIsPageInUse` global listeners; gated mobile-only prefetches and `<MobileSearchOverlay>`; removed `text-rendering: optimizeLegibility` on `body`. |
| **Responsive Images (P1-14)** | `src/lib/cloudinaryLoader.js`, `next.config.mjs` | Replaced `unoptimized: true` with a custom Cloudinary `loader` emitting responsive `srcset` URLs directly from `res.cloudinary.com` with `f_auto,q_auto` (local/non-Cloudinary URLs pass through untouched, keeping \$0 Vercel Image Optimization cost). |

### 8.4 Remaining Follow-Up Items — All Resolved & Verified

| Item | Files Changed | Verified Result |
|---|---|---|
| **Public OG image compression** | `public/og image new .jpg` | **`1,296.2 KB` → `23.4 KB`** (`1200×630` progressive mozjpeg q82, **55.4× smaller**, well under WhatsApp's 300 KB limit; visually verified sharp). Served `200 OK` (`Content-Length: 23986`). |
| **Unused duplicate SVGs in `public/`** | Removed 9 byte-identical unreferenced files (`Work time-amico.svg`, `Tablet login-bro.svg`, 7× `undraw_* (1).svg`) | **`−220.9 KB`** removed; verified unreferenced across all of `src/` and SHA-256 identical to kept originals. |
| **Auth session hint cookie (P1-9)** | `src/app/api/auth/[...nextauth]/route.js`, `src/components/AuthProvider.jsx` | Sets/clears non-HttpOnly `cu_auth_hint=1` on sign-in, sign-out, and `/session` responses; skips `<SessionProvider>` and `/api/auth/session` on anonymous storefront visits (**verified `0` `/api/auth/session` requests on `/`**; `curl` with stale `cu_auth_hint=1` verified `Max-Age=0` clear). |
| **`contain-intrinsic-height` fine-tuning** | `src/app/theme.css` | Updated desktop hints to match verified rendered heights (`.home-product-section` `580px`, `#store-footer` `730px`). |
| **`/checkout` fallback logo contrast** | `src/features/checkout/components/CheckoutClient.jsx` | Passed `variant="light-surface"` to `StoreLogo` (matching `Navbar.jsx` so fallback text renders `text-primary` on the light checkout header instead of white-on-white; verified in source, non-empty checkout screenshot was not re-captured since the synthetic localStorage key did not match the cart key). |
| **`IntentLink` shared router context** | `src/components/IntentPrefetchProvider.jsx`, `src/hooks/useIntentPrefetch.js`, `src/app/(store)/layout.js` | Shared one `useRouter().prefetch` via React Context across all `IntentLink`s in `StoreLayout` (verified zero `IntentLink` usages outside `StoreLayout`). |

Final clean build after all changes: **`192/192` static/PPR routes in `10.4s`**, zero build or console errors on `/` and `/checkout`.
(Note: non-duplicate unused assets in `public/` such as `email-preview*.html`, `sw.js`, `bing_generated_qrcode.svg`, and single-copy `undraw_*.svg` illustrations were intentionally preserved unless you want a separate asset-pruning pass.)

---

## 9. Official MongoDB Agent Skills Audit & Verified `explain()` Proofs

Audited all **21 Mongoose models** in `src/models/`, all `.aggregate()` pipelines, `src/lib/mongooseConnect.js`, and search regex queries against the official [MongoDB Agent Skills](https://github.com/mongodb/agent-skills) (`mongodb-query-optimizer`, `mongodb-schema-design`, `mongodb-connection`, and `mongodb-search-and-ai`).

Every kept code change was benchmarked against a local **MongoDB 7** instance (`cu_mongo_bench`) seeded with realistic e-commerce scale: **2,000 products**, **10,000 orders** (~30,000 line items), **5,000 reviews**, **2,000 invoices**, **1,000 stock requests**, and **1,000 abandoned carts**, using `explain("executionStats")` and result-parity checks.

### 9.1 Verified Before vs. After `explain("executionStats")` & Timing Proofs

| Query / Optimization | Before (Plan · Keys / Docs · Time) | After (Plan · Keys / Docs · Time) | Verified Impact |
|---|---|---|---|
| **Product `lowStock`** (`dashboard-queries.js:26`, new `{ showOnStore: 1, stockQuantity: 1 }`) | `SORT <- FETCH <- IXSCAN(showOnStore_1_createdAt_-1)` · `1,800 / 1,800 → 8` · `3 ms` warm (`45 ms` cold) | `LIMIT <- FETCH <- IXSCAN(showOnStore_1_stockQuantity_1)` · **`8 / 8 → 8`** · **`1 ms` warm (`2 ms` cold)** | **225× fewer keys & docs; in-memory `SORT` eliminated** |
| **`getStoreProductSlugs()`** (`product-queries.js:547`, `{ showOnStore: true }`, `{ slug: 1, _id: 0 }`) | `PROJECTION_SIMPLE <- FETCH <- IXSCAN(showOnStore_1_createdAt_-1)` · `1,801 / 1,800 → 1,800` · `3 ms` warm (`19 ms` cold) | `PROJECTION_COVERED <- IXSCAN(showOnStore_1_slug_1)` · **`1,800 / 0 → 1,800`** · **`5 ms` warm (`4 ms` cold)** | **100% covered query (`docsExamined: 0`)** |
| **Order admin list** (`order-queries.js:153`, exact `isDeleted: false, isDraft: false` vs `$ne: true`) | `LIMIT <- FETCH <- IXSCAN(createdAt_-1)` · `21 / 21 → 20` · `1 ms` warm (`8 ms` cold) | `LIMIT <- FETCH <- IXSCAN(isDraft_1_isDeleted_1_createdAt_-1)` · **`20 / 20 → 20`** · **`0 ms` warm (`1 ms` cold)** | **Matches compound ESR index directly** |
| **Order `deliveredPaidCount`** (`order-queries.js:226`, exact `false` equality) | `FETCH <- IXSCAN(isDeleted_1_isDraft_1_status_1_paymentStatus_1_createdAt_-1)` · `472 / 467 → 467` · `3 ms` warm (`9 ms` cold) | `PROJECTION_SIMPLE <- FETCH <- IXSCAN(isDeleted_1_isDraft_1_status_1_paymentStatus_1_createdAt_-1)` · **`467 / 467 → 467`** · **`3 ms` warm (`4 ms` cold)** | **No overscan keys (`472 → 467`)** |
| **Order `statusCounts` `$group`** (`order-queries.js:210`, exact `false` equality) | `PROJECTION_COVERED <- IXSCAN(isDeleted_1_isDraft_1_status_1_createdAt_-1)` · `9,802 / 0 → 9,800` · `20 ms` | `PROJECTION_COVERED <- IXSCAN(isDeleted_1_isDraft_1_status_1_createdAt_-1)` · **`9,800 / 0 → 9,800`** · **`18 ms`** | **Covered scan, exact key count** |
| **`dashboard-queries.js` `$facet` split** (10-branch Order `$facet` + 2-branch Product `$facet` → parallel targeted queries) | `222.59 ms` avg | **`93.76 ms` avg** | **2.37× faster (−57.9%)** |
| **Review `approvedReviewFilter` on hot product (`500` reviews)** (new `{ productId: 1, status: 1, createdAt: -1 }`, `limit 10`) | `SORT <- FETCH <- IXSCAN(productId_1_isApproved_1_createdAt_-1)` · `500 / 500 → 10` · `1 ms` | `LIMIT <- FETCH <- SORT_MERGE <- IXSCAN(productId_1_status_1_createdAt_-1) ...` · **`10 / 10 → 10`** · **`1 ms`** | **50× fewer keys & docs; in-memory `SORT` eliminated** *(small 3-review products scan 3/3 in 0–1 ms either way)* |
| **Orders `isDeleted: true`** (after removing single-field `isDeleted_1`) | Redundant `isDeleted_1` index | `FETCH <- IXSCAN(isDeleted_1_createdAt_-1)` · **`100 / 100 → 100`** · **`1 ms`** | **1 redundant index safely replaced** |
| **AbandonedCart reverse sort** (after dropping `{ createdAt: -1 }`) | Separate `{ createdAt: -1 }` index | `LIMIT <- FETCH <- IXSCAN(createdAt_1)` (TTL index read backwards) · **`20 / 20 → 20`** · **`0 ms`** | **1 redundant index safely replaced** |
| **Product regex search** (`/zzznonexistent/i`, `showOnStore: true`) | `FETCH <- IXSCAN(showOnStore_1_createdAt_-1)` · `1,800 / 1,800 → 0` · `49 ms` (`52 ms` first run) | **Not changed in code** — requires Atlas Search (self-managed MongoDB 7 lacks `$search`) | **Documented Atlas Search index JSON below (§9.5)** |

**Parity & Build Verification:**
- `orders` filter parity: `{ isDeleted: { $ne: true }, isDraft: { $ne: true } }` → **`9,800`** vs `{ isDeleted: false, isDraft: false }` → **`9,800`** (exact match).
- `dashboard-queries.js` output parity (`task-839.log`): `draftOrders: true`, `confirmedOrders: true`, `shippedOrders: true`, `outForDeliveryOrders: true`, `totalOrders: true`, `totalRevenue: true`, `dailyConfirmed: true` (**`ALL TRUE: true`**).
- Production build after all 11 edits (`npm run build`, Next.js `16.5.3` Turbopack): **passed (`exit code 0`, `192/192` static/PPR routes in `11.6s`)**.

### 9.2 Tested & Intentionally NOT Changed (Proof-Backed Restraint)

- **`getAdminTopProductsPage` (`src/features/product/product-queries.js:785`):** Benchmarked `94.82 ms` before vs `98.69 ms` after — no speedup on single-pass aggregation, so left untouched.
- **`Order` multikey index `{ status: 1, customerEmail: 1, 'items.productId': 1, createdAt: -1 }` (~1,012 KB in `cu_mongo_bench`):** **Kept** because `src/features/review/review-actions.js:184,287` and `src/features/product/product-actions.js:558` query `'items.productId'`.
- **`getStorefrontTestimonials` (`src/features/review/review-queries.js:28`):** Left sorting by `{ updatedAt: -1, createdAt: -1 }` so toggling `showOnHome` in admin preserves expected ordering.
- **`Product` regex search (`product-queries.js:328,718,993,1022,1146`):** Proven full active-catalog scan (`1,800 docs / 49–52 ms`). Per `mongodb-search-and-ai`, did **not** add a `$text` index or regex workaround; provided the official Atlas Search index JSON in §9.5.

### 9.3 Summary of 11 Modified Files (`+159 / -207`)

| File | Change & Official Skill Principle |
|---|---|
| `src/models/Product.js` | Added `ProductSchema.index({ showOnStore: 1, stockQuantity: 1 })` (ESR rule for `lowStock`). |
| `src/models/Review.js` | Added `ReviewSchema.index({ productId: 1, status: 1, createdAt: -1 })`; removed redundant `index: true` on `productId` and `showOnHome` (covered by compound index prefixes). |
| `src/models/Order.js` | Removed duplicate `index: true` on `idempotencyKey` (already `unique: true, sparse: true`) and redundant `index: true` on `isDeleted` (prefix of `{ isDeleted: 1, createdAt: -1 }`). |
| `src/models/StockRequest.js` | Removed redundant `index: true` on `productId` (prefix of `{ productId: 1, status: 1, email: 1 }`) and `status` (prefix of `{ status: 1, createdAt: -1 }`). |
| `src/models/AbandonedCart.js` | Removed redundant `index: true` on `phone` (prefix of `{ phone: 1, status: 1 }`) and redundant `{ createdAt: -1 }` (TTL `{ createdAt: 1 }` serves reverse sorts). |
| `src/models/OrderLog.js` | Removed redundant `index: true` on `orderId` (prefix of `{ orderId: 1, createdAt: -1 }`). |
| `src/models/Payment.js` | Removed redundant `index: true` on `invoiceId` (prefix of `{ invoiceId: 1, paymentDate: -1 }`). |
| `src/lib/mongooseConnect.js` | Lowered serverless `maxPoolSize` from `10` → **`5`** (`mongodb-connection` serverless guidance: `3–5` per function instance; `Total = instances × (maxPoolSize + 2) × replica members`). |
| `src/features/product/product-queries.js` | `getStoreProductSlugs()` switched to `{ showOnStore: true }` + `.select({ slug: 1, _id: 0 })` (covered query). |
| `src/features/order/order-queries.js` | Switched `isDeleted` / `isDraft` filters from `{ $ne: true }` to exact `false` equality in `getAdminOrdersPage`, `statusCounts`, `draftCount`, and `deliveredPaidCount`. |
| `src/features/dashboard/dashboard-queries.js` | Replaced the 10-branch Order `$facet` and 2-branch Product `$facet` with parallel targeted queries using exact `activeOrderFilter = { isDeleted: false, isDraft: false }`. |

*(Note: 10 redundant schema declarations were removed in total — 9 distinct indexes to drop on Atlas plus 1 duplicate `idempotencyKey` declaration. Exact `totalIndexSize` savings on Atlas will depend on actual data distribution and WiredTiger page compaction; in the synthetic `cu_mongo_bench` container, `stockrequests` dropped from `6` → `4` indexes / `156.0 KB` → `132.0 KB` while `orders` moved from `19` → `18` indexes. Because `mongooseConnect.js` sets `autoIndex: false`, none of these index changes run automatically on deploy.)*

### 9.4 Safe Production Atlas Rollout Commands

Because `mongooseConnect.js` sets `autoIndex: false`, apply these in order via `mongosh` against your Atlas cluster (take a snapshot / verify legacy documents first):

```javascript
// 1. Idempotent backfill BEFORE deploying exact `false` equality filters on orders
db.orders.updateMany(
  { isDeleted: { $exists: false } },
  { $set: { isDeleted: false } }
);
db.orders.updateMany(
  { isDraft: { $exists: false } },
  { $set: { isDraft: false } }
);
// Optional: verify 0 remaining docs with null/missing flags before deploy
db.orders.countDocuments({ $or: [{ isDeleted: null }, { isDraft: null }] });

// 2. Create the 2 new proven compound indexes
db.products.createIndex({ showOnStore: 1, stockQuantity: 1 });
db.reviews.createIndex({ productId: 1, status: 1, createdAt: -1 });

// 3. Hide the 9 redundant indexes first (reversible!), monitor Atlas Slow Queries / $indexStats for 7 days
db.orders.hideIndex("isDeleted_1");
db.reviews.hideIndex("productId_1");
db.reviews.hideIndex("showOnHome_1");
db.stockrequests.hideIndex("productId_1");
db.stockrequests.hideIndex("status_1");
db.abandonedcarts.hideIndex("phone_1");
db.abandonedcarts.hideIndex("createdAt_-1");
db.orderlogs.hideIndex("orderId_1");
db.payments.hideIndex("invoiceId_1");

// 4. After confirming zero regressions over 7 days, drop the hidden indexes permanently
// db.orders.dropIndex("isDeleted_1");
// db.reviews.dropIndex("productId_1");
// db.reviews.dropIndex("showOnHome_1");
// db.stockrequests.dropIndex("productId_1");
// db.stockrequests.dropIndex("status_1");
// db.abandonedcarts.dropIndex("phone_1");
// db.abandonedcarts.dropIndex("createdAt_-1");
// db.orderlogs.dropIndex("orderId_1");
// db.payments.dropIndex("invoiceId_1");
```

### 9.5 Official Atlas Search Index JSON (Replaces `Product.Name` Regex Scan)

Create this Atlas Search index named `products_search` on the `products` collection (Atlas UI → Search → Create Search Index → JSON Editor) to replace the proven `1,800 docs / 49–52 ms` regex scans in `product-queries.js` with typo-tolerant full-text + autocomplete search and instant `showOnStore` / `Category` / `Price` filtering:

```json
{
  "mappings": {
    "dynamic": false,
    "fields": {
      "Name": [
        { "type": "string", "analyzer": "lucene.standard" },
        {
          "type": "autocomplete",
          "tokenization": "edgeGram",
          "minGrams": 2,
          "maxGrams": 15,
          "foldDiacritics": true
        }
      ],
      "shortDescription": {
        "type": "string",
        "analyzer": "lucene.standard"
      },
      "Description": {
        "type": "string",
        "analyzer": "lucene.standard"
      },
      "slug": {
        "type": "token"
      },
      "showOnStore": {
        "type": "boolean"
      },
      "Category": {
        "type": "objectId"
      },
      "Price": {
        "type": "number"
      }
    }
  }
}
```

