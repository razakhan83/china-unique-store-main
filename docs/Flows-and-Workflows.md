# Flows and Workflows

**Part of:** [[Index]] · **See also:** [[Skills-and-TechStack]], [[Architecture]], [[API-Routes-and-Models]]

---

## Overview

This document maps every major data flow in the China Unique Store — from user interactions through client state, server actions, database writes, and background side-effects.

---

## FLOW 1: Authentication

### 1A — Google OAuth Sign-In

```
User clicks "Sign in with Google"
  │
  └─► GoogleSignInButton.jsx on /auth/signin → signIn('google') called
        │
        └─► NextAuth /api/auth/signin → Google OAuth redirect
              │
              ▼
          Google returns code
              │
              ▼
          NextAuth signIn callback (src/features/user/user-auth.js)
              ├─ mongooseConnect()
              ├─ User.findOne({ email }) → check if disabled
              ├─ User.findOneAndUpdate(..., { upsert: true }) → create or update user
              ├─ claimGuestOrdersOnSignIn() → guest orders from this browser move into the account
              ├─ If NEW user: Notification.create({ type: 'user', message: 'New user ... just signed up' })
              └─ return true (allow sign-in)
                    │
                    ▼
              JWT callback fires
                    ├─ normalizeEmail(email)
                    ├─ isAdminEmail(email) → check ADMIN_EMAIL env vars
                    ├─ Settings.adminEmails + staffMembers → admin check and staff permissions
                    ├─ User.findOne() → check disabled + forceLogoutAt
                    └─ Embed { isAdmin, permissions } in JWT token
                          │
                          ▼
                    session callback → exposes session.user.isAdmin and permissions to client
```

**Technologies:** [[Skills-and-TechStack#3. Authentication — NextAuth v4]], MongoDB

### 1B — Admin Credentials Login

```
Admin navigates to /admin/login
  │
  └─► signIn('credentials', { email, password })
        │
        └─► CredentialsProvider.authorize()
              ├─ isAdminEmail(email) AND bcrypt.compare(password, ADMIN_PASSWORD_HASH env var)?
              │    └─ Yes → return { id: '1', name: 'Raza Admin', email }
              └─ No → return null (login fails)
```

### 1C — Staff Access

```
Owner (email in ADMIN_EMAIL / ADMIN_EMAILS) opens /admin/roles/access
  │
  └─► saveStaffMemberAction({ email, name, role, permissions })
        ├─ isRootAdmin()? No → { success: false, error }
        ├─ Role presets: src/features/user/user-staff-roles.js
        └─ Saves Settings.staffMembers + Settings.adminEmails
              │
              └─► JWT callback reads the new permissions on the next request
```

Updating or removing staff and changing admin emails is owner-only too. The old guest/demo login no longer exists.

### 1D — JWT Validation on Every Request

```
Any protected page/action loads
  │
  └─► getServerSession(authOptions)
        │
        └─► JWT callback re-runs:
              ├─ Check User.disabled → return null (invalidates session)
              └─ Check User.forceLogoutAt > token.iat → return null
```

**Guard functions:**
- `requireAdmin({ permission })` → `src/features/user/user-guards.js` → redirects to `/admin/login` if not admin, to `/admin` without the permission
- `requireApiAdmin({ permission })` → same file → returns a 401/403 JSON response; used by route handlers and admin Server Actions
- `hasPermission(session, permission)` → `src/features/user/user-permissions.js`
- `src/proxy.js` → stops non-admins on `/admin/*` and `/api/admin/*` before anything renders

---

## FLOW 2: Store Page Rendering (RSC + Cache)

### 2A — Home Page Initial Load

```
Browser requests /
  │
  ▼
src/app/(store)/layout.js → CartProvider → WishlistProvider → StoreShell
        │                     (AuthProvider sits above, in src/app/layout.js)
        ▼
StoreShell.jsx  ← 'use cache' + cacheLife('foreverish') + cacheTag('categories','settings')
  ├─ getStoreCategories() → fetch from MongoDB (cached)
  ├─ getStoreSettings() → fetch from MongoDB (cached)
  └─ Renders: LayoutWrapper → children, TrackingScripts
        │
        ▼
src/app/(store)/page.js (synchronous, only composes)
        ├─ <HomeSections />              ← first 3 sections, in the static HTML
        └─ <AfterFirstPaint>
              ├─ <HomeSections isLowerPart />
              ├─ <HomeStats />           ← getStoreStats(), cached for hours
              ├─ <HomeProductMarquee />  ← own Suspense + skeleton
              └─ <HomeBelowFold />
                    │
                    ▼
        HomeSections (async, 'use cache') → getStorefrontHomePage()
              ├─ HomePage document, categories, products, limited offers, testimonials
              └─ HomeSectionRenderer → HeroSlider, HomeCategoriesGrid, CategoryProductSlider, ...
```

**Technologies:** [[Skills-and-TechStack#1. Core Framework — Next.js 16 App Router]], [[Skills-and-TechStack#14-caching-next-16-use-cache]]

### 2B — Products Page (Filtered Catalog)

```
User navigates to /products?category=X&search=Y&sort=Z&page=N
  │
  ▼
src/app/(store)/(shop)/products/(catalog)/page.js (synchronous)
  ├─ searchParams.then(parseCatalogSearchParams) → filters promise
  ├─ Header, toolbar, sidebar and grid: each in its own <Suspense> with a skeleton
  └─ ProductsResults (async) → getProductsList({ category, search, sort, page, price })
        ├─ Compound indexes: showOnStore + Category + createdAt
        ├─ Text search via $regex on Name (not Atlas Search)
        └─ ProductsInfiniteGrid (client) → fetchMoreProductsAction() while scrolling
              │
              ▼
  User changes filter → URL param update → Next.js soft navigation → grid skeleton → new results
```

### 2C — Product Detail Page

```
User navigates to /products/[id]
  │
  ▼
src/app/(store)/(shop)/products/[id]/page.jsx (synchronous)
  ├─ generateMetadata() → getProductMetadata() → OG/Twitter metadata from product SEO fields
  ├─ ProductStructuredData → JSON-LD
  ├─ ProductHero (async) → getProductForPage(slug), cacheTag(`product-${slug}`)
  │    ├─ ProductGallery (Embla carousel)
  │    └─ ProductActions (client) → Add to Cart, requestRestockAction()
  ├─ ProductTabs → description and reviews, own Suspense
  ├─ RelatedProducts → own Suspense
  └─► ProductViewTracking (client) → fires trackViewContentEvent() on mount
              ├─ window.fbq('track', 'ViewContent')
              └─ POST /api/tracking/meta (CAPI dedup)
```

---

## FLOW 3: Cart and Add to Cart

```
User clicks "Add to Cart" (ProductCardAddToCartButton.jsx or ProductActions.jsx)
  │
  ▼
useCartActions().addToCart(product, qty)   [src/features/cart/providers/CartContext.jsx]
  │
  ├─ normalizeCartItem() → resolves discountedPrice, ID, Images, variant/pack
  │
  ├─ setCart(mergeCartItems) → immediate UI update
  │    └─ effect → localStorage.setItem('china_unique_items_cart_v2', JSON)
  │
  ├─ trackAddToCartEvent()
  │    ├─ window.fbq('track', 'AddToCart')
  │    └─ POST /api/tracking/meta
  │
  └─ sonner toast: "Added to your cart" + "View cart" action button
```

**Cart Drawer opens → CartDrawer.jsx:**
```
CartDrawer renders cart items from useCartItems()
  ├─ Shows item list with quantity controls (updateQuantity)
  ├─ Free shipping progress
  └─ Checkout → /checkout (coupon and city are entered there)
```

**Technologies:** [[Skills-and-TechStack#4. State Management — React Context]]

---

## FLOW 4: Checkout and Order Placement

```
User on /checkout page
  │
  ▼
GET /api/user/settings + getLastOrderDetailsAction() → pre-fill form if logged in
  │
  ▼
User fills form: name, phone, address, city, landmark, notes, coupon
  │
  ├─ POST /api/cart/sync → AbandonedCart, so an unfinished checkout can be followed up
  │
  ├─ validateCouponAction(code, subtotal, email, phone) → Server Action
  │    ├─ Coupon.findOne({ code: code.toUpperCase() })
  │    ├─ Checks: isActive, startDate, endDate, minOrderAmount, usageLimitPerCoupon
  │    ├─ Per-user limit: queries Order history by email OR phone regex
  │    └─ Returns { success, coupon } or { success: false, message }
  │
  ├─ trackInitiateCheckoutEvent() → fires on checkout page mount
  │
  └─ User clicks "Place Order" → submitOrderAction(input)
        │
        ▼
  submitOrderAction (src/features/order/order-actions.js) — 'use server'
        │
        ├─ submitOrderSchema (Zod), idempotencyKey check, rate limits per IP and phone
        │
        ├─ buildOrderItemsWithSourcing(items)   [order-fulfillment.js]
        │    ├─ Product.find({ slug/id in items })  ← MongoDB
        │    ├─ Resolves the selling price
        │    ├─ Fetches Vendor details for each product vendor
        │    └─ Returns normalizedItems with sourcingVendors attached
        │
        ├─ getStoreSettings() → shipping rates, free shipping threshold, payment methods
        │
        ├─ validateCouponLogic() → coupon re-validation (server-side)
        │
        ├─ calculateCheckoutPricing()   [order-checkout-pricing.js]
        │    ├─ isKarachi? → karachiDeliveryFee : outsideKarachiDeliveryFee
        │    ├─ freeShippingThreshold check
        │    ├─ Coupon discount: percentage / fixed_amount / free_shipping
        │    └─ Tax, when enabled
        │
        ├─ withStockTransaction()   [order-inventory.js] ← all or nothing
        │    ├─ Coupon.updateOne → $inc usedCount
        │    ├─ reserveStockForCheckout() → takes stock, refuses if not enough is left
        │    └─ Order.create({ orderId, secureToken, items, totalAmount, ... })
        │
        ├─ Guests: order ID saved in the cu_guest_orders cookie
        │
        └─ after() ← Non-blocking background tasks (Next.js after hook):
              ├─ Invoice.create (DRAFT) and link it to the order
              ├─ updateTag('orders', 'admin-dashboard', `product-${slug}`)
              │
              ├─ sendOrderEmails({ order, customerName, userEmail })
              │    ├─ Resend → admin notification email
              │    └─ Resend → customer confirmation email
              │
              ├─ sendPurchaseTrackingEvents()
              │    ├─ Meta CAPI: POST graph.facebook.com/v20.0/.../events
              │    └─ TikTok Events API: POST business-api.tiktok.com
              │
              ├─ Signed in: User.findOneAndUpdate → profile (name, phone, city, address)
              ├─ Notification.create({ type: 'order', message: 'New Order...' })
              └─ AbandonedCart → RECOVERED
```

**Return value:**
```json
{
  "success": true,
  "orderId": "ORD-XXXXXXXX",
  "orderRecordId": "...",
  "secureToken": "...",
  "paymentMethod": "...",
  "items": [],
  "totalAmount": 2500,
  "whatsappUrl": "https://wa.me/923001234567?text=..."
}
```

The `whatsappUrl` pre-fills a WhatsApp message with the full order summary.

---

## FLOW 5: Order Tracking (Customer-Facing)

```
Customer on /orders (My Orders page)
  │
  ├─ If logged in: getUserOrders(email) → Order.find({ customerEmail })
  └─ If guest: GuestOrderLookupForm → trackGuestOrderAction({ orderId, phone })
                                    → redirect to /orders/[id]?token=secureToken
        │
        ▼
  OrdersClient.jsx (client component)
        ├─ Shows all orders sorted by createdAt desc
        ├─ Status badge: Order Confirmed → In Process → Packed → Shipped → Out For Delivery → Delivered
        ├─ "Track Order" → /orders/[id] (detailed view)
        ├─ NocTrackingModal → GET /api/courier/track (live parcel status)
        └─ InvoiceButton → generates PDF via src/features/invoice/invoice-generator.js (jsPDF)
```

`LinkOrdersForm` → `linkOrdersAction(phone)` moves guest orders from the same browser into the signed-in account.

---

## FLOW 6: Wishlist Sync

```
Guest user adds to wishlist
  └─► WishlistContext:
        ├─ saveGuestWishlist() → localStorage
        └─ trackAddToWishlist() → fbq('AddToWishlist') + POST /api/tracking/meta

Logged-in user adds to wishlist
  └─► WishlistContext:
        ├─ Store updates at once (rolled back if the action fails)
        ├─ addToWishlistAction(productId) / removeFromWishlistAction(productId)
        │    └─ User.findOneAndUpdate({ email }, { $addToSet: { wishlist: productId } })
        └─ trackAddToWishlist()

User logs in
  └─► WishlistContext detects session change:
        ├─ Guest IDs in localStorage → mergeWishlistAction(ids) → merge to DB, clear localStorage
        └─ No guest IDs → GET /api/wishlist
```

---

## FLOW 7: Admin Product Management

```
Admin navigates to /admin/products
  │
  ▼
AdminProducts.jsx (async) → requireAdmin({ permission: 'viewProducts' })
  └─ getAdminProductsPage(filters) → Product.find() with PRODUCT_ADMIN_PROJECTION
  │
  ▼
AdminProductsClient renders (client)
  │
  ├─ Quick Edit (inline):
  │    └─ ProductQuickViewDialog.jsx → getProductDetailsAction()
  │
  ├─ Toggle Live/Hidden:
  │    └─ toggleProductLiveAction(id, true/false)
  │         ├─ Product.updateOne({ showOnStore })
  │         └─ updateTag('products', `product-${slug}`, 'admin-dashboard', 'home-sections')
  │
  └─ Add New Product:
        └─ Admin fills form → Images uploaded to Cloudinary:
              Client: uploadImageDataUrl()
                ├─ GET /api/cloudinary-sign → server signs timestamp
                └─ POST https://api.cloudinary.com/v1_1/.../image/upload
                      │
                      └─ POST /api/images/placeholder → generates blurDataURL
              │
              └─ Server Action: createProductAction() (updateProductAction() when editing)
                    ├─ Product.create({ ...fields, slug: slugify(Name) })
                    └─ refreshProduct(product) + updateTag('admin-dashboard', 'home-sections', ...)
```

---

## FLOW 8: Admin Order Management

```
Admin on /admin/orders
  │
  ▼
AdminOrders.jsx (async) → getAdminOrdersPage({ status, search, page }) → Order.find() with status filter
  └─ getOrderStatusQueryValue(status) → handles legacy status aliases
        │
        ▼
  Admin clicks order → /admin/orders/[id]
        ├─ Update status or tracking: updateOrderAction(id, updates)
        │    ├─ transitionError() → only allowed status steps
        │    ├─ saveOrderWithStock() → order + product stock in one transaction
        │    ├─ OrderLog.create({ orderId, previousStatus, newStatus }) ← audit trail
        │    ├─ Delivered → after() → sendOrderDeliveredEmail()
        │    └─ updateTag('orders', 'admin-dashboard')
        │
        ├─ Many orders at once: bulkUpdateOrderStatusAction()
        │
        ├─ Courier: bookCourierAction() → NOC parcel, slip and tracking number
        │    └─ POST /api/admin/courier/sync-status → refresh parcel status
        │
        ├─ Bank deposit: markBankPaymentReceivedAction(); refunds: refundOrderAction()
        │
        └─ Soft Delete: deleteOrderAction()
              └─ { isDeleted: true, deletedAt: now() }, linked invoice moves to trash too
                    └─ TTL index auto-purges after 50 days
```

---

## FLOW 9: Homepage Builder (Admin)

```
Admin on /admin/home-page
  │
  ▼
AdminHomePageBuilder.jsx (async) → getAdminHomePageBuilderData()
  │
  ▼
HomePageBuilderClient.jsx ('use client')
  ├─ @dnd-kit DnD context → drag to reorder sections
  ├─ Each section type: HeroSlider, ProductBanner, ProductCollection, etc.
  ├─ Edit section properties inline (title, link, collectionKey, productLimit)
  └─ "Save" → updateHomePageAction() Server Action
        ├─ Saves the HomePage singleton
        └─ updateTag('home-page-v3') + revalidateTag('home-page', 'home-sections')
```

---

## FLOW 10: Marketing Tracking Pipeline

```
Client-Side (browser):
  TrackingScripts.jsx → injects fbq() pixel + ttq() TikTok pixel
  analytics-client-tracking.js:
    ├─ PageView → on every route change (TrackingPageView.jsx)
    ├─ ViewContent → ProductViewTracking.jsx (product page mount)
    ├─ AddToCart → CartContext.addToCart()
    ├─ AddToWishlist → WishlistContext
    ├─ Search → NavbarSearchPanel.jsx, MobileSearchOverlay.jsx
    ├─ InitiateCheckout → checkout page mount
    └─ Purchase → CheckoutClient.jsx, after submitOrderAction succeeds

Server-Side CAPI (dedup):
  Every client event also fires:
    POST /api/tracking/meta → sendMetaCustomTrackingEvent()
      ├─ Reads fbp/fbc cookies
      ├─ sha256 hashes user data (email, phone)
      └─ POST graph.facebook.com/v20.0/{pixelId}/events
           (same eventID as client → Meta deduplicates)

Order placed:
  after() hook → sendPurchaseTrackingEvents()
    ├─ Meta CAPI Purchase event (with order data)
    └─ TikTok CompletePayment event
```

---

## FLOW 11: Image Upload (Cloudinary Signed Upload)

```
Admin selects image in product form
  │
  ▼
uploadImageDataUrl(dataUrl, folder) [src/lib/cloudinaryUpload.js]
  │
  ├─ Step 1: GET /api/cloudinary-sign?folder=X
  │    └─ Server: cloudinary.utils.api_sign_request() → returns { signature, timestamp, apiKey, cloudName }
  │
  ├─ Step 2: POST https://api.cloudinary.com/v1_1/{cloudName}/image/upload
  │    └─ FormData: file + signature + api_key + timestamp
  │         └─ Returns: { secure_url, public_id }
  │
  ├─ Step 3: POST /api/images/placeholder
  │    └─ Server: fetches image → generates base64 blur placeholder
  │         └─ Returns: { blurDataURL }
  │
  ├─ If the direct upload fails: POST /api/cloudinary-upload (server-side upload)
  │
  └─ Returns: { url, publicId, blurDataURL }
        └─ Stored in Product.Images[] MongoDB array
```

---

## FLOW 12: SEO AI Generation

```
Admin on product edit page → clicks "Generate SEO"
  │
  ▼
generateProductSeoAction({ title, category, description })
  ├─ getEditError() → needs the editProducts permission
  ├─ generateProductSeo()   [src/features/product/product-seo-generator.js]
  │    └─ Gemini REST API (gemini-2.5-flash), with retry
  └─ Returns: { seoTitle, seoDescription, seoKeywords }
        └─ Admin reviews and saves with product
```

---

## FLOW 13: Notification Center (Admin)

```
Events that create notifications:
  ├─ New user signup → signIn callback → Notification.create({ type: 'user' })
  ├─ New order placed → submitOrderAction after() → Notification.create({ type: 'order' })
  └─ New review submitted → submitReviewAction → Notification.create({ type: 'review' })

Admin views notifications:
  AdminNotificationCenter.jsx (client)
    ├─ GET /api/admin/notifications → getRecentNotifications()
    ├─ Polling via SWR (every 30 seconds while live updates are on)
    ├─ Click notification → navigate to deep link
    └─ Mark as read → markNotificationsReadAction({ id } or { all })
```

---

## FLOW 14: Newsletter

```
Visitor enters an email in NewsletterForm.jsx (homepage footer)
  │
  └─► subscribeToNewsletterAction(email)
        ├─ Rate limit: 10 per minute per IP
        ├─ Validates the address (Zod)
        └─ NewsletterSubscriber upsert → { success: true }, also when already subscribed

Admin opens /admin/newsletter
  └─► getNewsletterSubscribers() → list
        └─ Remove → removeNewsletterSubscriberAction(id) (needs viewCustomers)
```

---

## Data Flow Summary Diagram

```
Browser (Client)
    │
    ├─► React Contexts (Cart, Wishlist) ──► localStorage
    │
    ├─► Server Actions (src/features/<domain>/<domain>-actions.js)
    │       └─► mongooseConnect() ──► MongoDB Atlas
    │               ├─ Product / Order / Coupon / User / ...
    │               └─ updateTag() / revalidateTag() ──► Next.js Cache
    │
    ├─► Route Handlers (API)
    │       ├─ /api/auth → NextAuth
    │       ├─ /api/tracking/meta → Meta CAPI
    │       ├─ /api/cloudinary-sign → Cloudinary
    │       └─ /api/admin/* → src/features/<domain>/<domain>-queries.js → MongoDB
    │
    └─► External Services
            ├─ Google OAuth (auth)
            ├─ Cloudinary CDN (images)
            ├─ Resend (email)
            ├─ Meta Graph API (pixel CAPI)
            └─ TikTok Events API (pixel CAPI)
```

---

*Next: [[Architecture]] · [[API-Routes-and-Models]]*
