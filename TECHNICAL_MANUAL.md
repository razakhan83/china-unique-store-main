# China Unique Items Technical Manual

## 1. Project Overview

This project is a full-stack ecommerce application built on the Next.js App Router, using MongoDB via Mongoose, `next-auth` for authentication, and a hybrid rendering model that mixes:

- server-rendered route segments
- client components for interactivity
- route handlers for API endpoints
- server actions for privileged write operations
- tag-based cache invalidation for storefront freshness

Routes live under [`src/app`](src/app), with a clear split between:

- `src/app/(store)` for the public storefront
- `src/app/admin` for the internal admin workspace
- `src/app/api` for route handlers

Business code lives under [`src/features`](src/features), one folder per domain (`analytics`, `cart`, `category`, `checkout`, `coupon`, `dashboard`, `feedback`, `home`, `invoice`, `newsletter`, `notification`, `order`, `product`, `review`, `settings`, `user`, `vendor`). Each holds its queries, server actions, cache tags, components, hooks and providers. Shared UI is in [`src/components`](src/components), shared helpers in [`src/lib`](src/lib).

The current implementation behaves like a headless-lite commerce system: catalog, cart, checkout, orders, reviews, wishlist, user profile settings, tracking, and admin content operations are all implemented inside the same monorepo.

## 2. System Architecture & Tech Stack

### 2.1 Core Stack

Observed from [`package.json`](package.json):

- Framework: `next@^16.5.3`
- React: `react@^19.3.1`, `react-dom@^19.3.1`
- Authentication: `next-auth@^4.24.15`
- Database: MongoDB + `mongoose@^9.13.6`
- Validation: `zod@^4.6.7`
- Styling: Tailwind CSS v4 + CSS variables in [`globals.css`](src/app/globals.css)
- UI primitives: shadcn/ui with Base UI in [`src/components/ui`](src/components/ui)
- Notifications: `sonner`
- Image/media: Cloudinary
- Email: Resend
- Export/reporting: ExcelJS, jsPDF, jspdf-autotable
- Live visitors: Pusher
- Carousels: Embla + custom CSS scroll-snap carousels

### 2.2 Next.js Configuration

Observed in [`next.config.mjs`](next.config.mjs):

- `cacheComponents: true`
- `partialPrefetching: true`
- custom `cacheLife.foreverish` and `cacheLife.adminDashboard`
- `reactCompiler: true`
- server action bodies up to 4 MB
- security headers, including a Content-Security-Policy
- `allowedDevOrigins` contains a local IP for LAN access
- browser logs are forwarded to terminal
- images are `unoptimized: true`
- remote images are allowed from Cloudinary and `googleusercontent.com`

Implication:

- the app relies on Next.js App Router caching APIs such as `cacheTag`, `cacheLife`, `updateTag`, `revalidateTag`, and `revalidatePath`
- image optimization is delegated to Cloudinary transforms rather than the Next image optimizer

### 2.3 App Router Structure

#### Root Layer

Key files under [`src/app`](src/app):

- [`layout.js`](src/app/layout.js): root HTML shell, metadata, `AuthProvider`, visitor tracker, toaster
- [`error.jsx`](src/app/error.jsx): route error boundary
- [`global-error.js`](src/app/global-error.js): root error boundary
- [`not-found.jsx`](src/app/not-found.jsx): global 404

There are no `loading.js` files: each page owns its `<Suspense>` boundaries, with skeletons exported from the component files.

#### Storefront Route Group

Under [`src/app/(store)`](src/app/(store)):

- `/`
- `/products`
- `/products/[id]`
- `/search`
- `/categories`
- `/cart`
- `/checkout`
- `/orders`
- `/orders/[id]`
- `/wishlist`
- `/settings`
- policy/info pages:
  - `/about-us`
  - `/contact-us`
  - `/faq`
  - `/privacy-policy`
  - `/refund-policy`
  - `/shipping-policy`
  - `/terms-of-service`
  - `/[slug]` for custom pages and URL redirects

`/auth/signin` sits outside this group, in `src/app/auth/signin`.

Store layout is defined in [`src/app/(store)/layout.js`](src/app/(store)/layout.js). Provider nesting is:

1. `AuthProvider` (in the root layout)
2. `CartProvider`
3. `WishlistProvider`
4. [`StoreShell`](src/components/StoreShell.jsx), cached: loads categories and settings
5. `LayoutWrapper`

This is the main storefront runtime composition.

#### Admin Route Tree

Under [`src/app/admin`](src/app/admin):

- `/admin`
- `/admin/login`
- `/admin/live-traffic`
- `/admin/products`
- `/admin/products/add`
- `/admin/products/edit/[id]`
- `/admin/categories`
- `/admin/vendors`
- `/admin/reviews`
- `/admin/restock-requests`
- `/admin/top-performing-products`
- `/admin/orders`
- `/admin/orders/[id]`
- `/admin/abandoned-carts`
- `/admin/invoices` (`new`, `[id]`, `[id]/edit`)
- `/admin/payments`
- `/admin/users`
- `/admin/users/[id]`
- `/admin/manual-customers`
- `/admin/feedback`
- `/admin/newsletter`
- `/admin/notifications`
- `/admin/marketing/...` (`campaigns`, `coupons`, `featured`, `limited-offers`, `social`)
- `/admin/home-page`
- `/admin/cover-photos`
- `/admin/custom-pages`
- `/admin/website/...` (`general`, `navigation`)
- `/admin/store-setup`
- `/admin/settings` (`payment`, `whatsapp`, `email`, `dark-mode`)
- `/admin/shipping`
- `/admin/roles/access`

Admin layout:

- [`src/app/admin/layout.js`](src/app/admin/layout.js) renders [`AdminShell.jsx`](src/components/admin/AdminShell.jsx), which fetches the session and renders [`AdminLayoutShell.jsx`](src/components/admin/AdminLayoutShell.jsx)
- `/admin/login` is in `src/app/(admin-login)`, outside that frame
- route protection starts in [`src/proxy.js`](src/proxy.js)
- the feature components also call [`requireAdmin()`](src/features/user/user-guards.js) server-side, with the staff permission they need

### 2.4 Rendering Model

The codebase uses:

- synchronous pages/layouts that only compose
- async server components in `src/features/<domain>/components` for data loading, each inside a page-owned `<Suspense>`
- client components for forms, drawers, carts, wishlists, navigation, and admin interactivity
- route handlers for HTTP endpoints, mostly reads
- server actions for write flows

This follows the Next.js guidance that browser APIs such as `localStorage`, event handlers, and effects belong in client components, while DB reads/writes and secrets stay server-side.

### 2.5 Caching Strategy

Reads live in `src/features/<domain>/<domain>-queries.js` (server-only), for example:

- `getStoreSettings` in [`settings-queries.js`](src/features/settings/settings-queries.js)
- `getStoreCategories` in [`category-queries.js`](src/features/category/category-queries.js)
- `getStorefrontHomePage` in [`home-queries.js`](src/features/home/home-queries.js)
- `getProductsList`, `getProductBySlug`, `getRelatedProducts`, `getAdminProductsPage` in [`product-queries.js`](src/features/product/product-queries.js)
- `getAdminOrdersPage` in [`order-queries.js`](src/features/order/order-queries.js)
- `getAdminUsersPage` in [`user-queries.js`](src/features/user/user-queries.js)
- `getAdminReviewsPage` in [`review-queries.js`](src/features/review/review-queries.js)
- `getAdminDashboardData` in [`dashboard-queries.js`](src/features/dashboard/dashboard-queries.js)

Observed cache behaviors:

- storefront reads use `'use cache'` with `cacheLife(...)` and `cacheTag(...)`
- writes expire tags via `updateTag(...)` or `revalidateTag(...)`
- some writes also call `revalidatePath(...)`

Cache tags are defined in each feature's `<domain>-cache.js`:

- `settings`, `custom-pages`
- `categories`
- `products`, `product-lists`, `feeds`, `product-${slug}`
- `home-page-v3`, `home-page`, `home-sections`, `cover-photos`
- `all-reviews`, `storefront-testimonials`, `reviews-${productId}`
- `orders`
- `admin-dashboard`

## 3. Database Schema

The app uses MongoDB collections via Mongoose models in [`src/models`](src/models).

### 3.1 `Product`

Defined in [`Product.js`](src/models/Product.js)

Fields:

- `Name: String` required
- `Description: String`
- `Price: Number` required
- `Images: [{ url, blurDataURL, publicId }]`
- `Category: ObjectId[]` refs `Category`
- `stockQuantity: Number`
- `StockStatus: 'In Stock' | 'Out of Stock'`
- `slug: String` unique
- `showOnStore: Boolean`
- `discountPercentage: Number`
- `isDiscounted: Boolean`
- `discountedPrice: Number | null`
- `isNewArrival: Boolean`
- `isBestSelling: Boolean`
- timestamps

Relationships:

- many-to-many-like category assignment through `Category[]`
- referenced by `Review.productId`
- referenced textually in `Order.items.productId`

### 3.2 `Category`

Defined in [`Category.js`](src/models/Category.js)

Fields:

- `name: String` unique
- `slug: String` unique
- `image: String`
- `imagePublicId: String`
- `blurDataURL: String`
- `sortOrder: Number`
- `isEnabled: Boolean`
- `showOnHome: Boolean`
- timestamps

Relationships:

- referenced by `Product.Category[]`

### 3.3 `Order`

Defined in [`Order.js`](src/models/Order.js)

Fields:

- `orderId: String` unique
- `customerEmail: String`
- `customerName: String`
- `customerPhone: String`
- `customerAddress: String`
- `customerCity: String`
- `landmark: String`
- `paymentMethod`, `paymentStatus`: values in [`order-payment.js`](src/features/order/order-payment.js)
- `weight: Number`
- `manualCodAmount: Number`
- `itemType: String`
- `orderQuantity: Number`
- `items: [{ productId, name, price, quantity, image, isReviewed }]`
- `totalAmount: Number`
- `status: 'Order Confirmed' | 'In Process' | 'Packed' | 'Shipped' | 'Out For Delivery' | 'Delivered' | 'Returned'`
- `courierName: String`
- `trackingNumber: String`
- `notes: String`
- `secureToken: String`
- timestamps

Relationships:

- one order has many embedded order items
- one order has many `OrderLog` entries
- order ownership is linked by `customerEmail` rather than foreign key

### 3.4 `User`

Defined in [`User.js`](src/models/User.js)

Fields:

- `name: String`
- `email: String` unique
- `image: String`
- `phone: String`
- `city: String`
- `address: String`
- `landmark: String`
- `disabled: Boolean`
- `forceLogoutAt: Date`
- `wishlist: String[]`
- timestamps

Relationships:

- `Review.userId` references `User`
- orders are linked logically by normalized email
- wishlist stores product IDs as strings

### 3.5 `Review`

Defined in [`Review.js`](src/models/Review.js)

Fields:

- `productId: ObjectId` ref `Product`
- `userId: ObjectId` ref `User`
- `userName: String`
- `rating: Number (1-5)`
- `comment: String`
- `status: 'Pending' | 'Approved' | 'Rejected'`
- `isApproved: Boolean` (legacy)
- `showOnHome: Boolean`
- timestamps

### 3.6 `Settings`

Defined in [`Settings.js`](src/models/Settings.js)

Singleton document keyed by `singletonKey = 'site-settings'`

Fields:

- general:
  - `storeName`
  - `supportEmail`
  - `businessAddress`
- social:
  - `whatsappNumber`
  - `facebookPageUrl`
  - `instagramUrl`
- tracking:
  - `trackingEnabled`
  - `facebookPixelId`
  - `facebookConversionsApiToken`
  - `facebookTestEventCode`
  - `tiktokPixelId`
  - `tiktokAccessToken`
- shipping:
  - `karachiDeliveryFee`
  - `outsideKarachiDeliveryFee`
  - `freeShippingThreshold`
- announcement:
  - `announcementBarEnabled`
  - `announcementBarText`
- admin control:
  - `adminEmails: String[]`
  - `staffMembers: [{ name, email, role, permissions, status }]`
- timestamps

### 3.7 `CoverPhoto`

Defined in [`CoverPhoto.js`](src/models/CoverPhoto.js)

Singleton document keyed by `singletonKey = 'home-cover-photos'`

Fields:

- `slides[]`
  - `desktopImage`
  - `tabletImage`
  - `mobileImage`
  - `alt`
  - `sortOrder`

### 3.8 `Notification`

Defined in [`Notification.js`](src/models/Notification.js)

Fields:

- `type: 'order' | 'review' | 'user'`
- `message`
- `link`
- `isRead`
- `metadata`
- timestamps

Used for admin notification center.

### 3.9 `OrderLog`

Defined in [`OrderLog.js`](src/models/OrderLog.js)

Fields:

- `orderId: ObjectId` ref `Order`
- `action`
- `details`
- `previousStatus`
- `newStatus`
- `adminName`
- `adminEmail`
- timestamps

### 3.10 Other Models

`AbandonedCart`, `Counter`, `Coupon`, `DailyTraffic`, `Feedback`, `HomePage`, `Invoice`, `ManualCustomer`, `NewsletterSubscriber`, `Payment`, `StockRequest` and `Vendor` are described in [`docs/API-Routes-and-Models.md`](docs/API-Routes-and-Models.md).

## 4. Authentication & Session Management

### 4.1 Provider Setup

Configured in [`src/features/user/user-auth.js`](src/features/user/user-auth.js)

Providers:

- Google OAuth
- Credentials provider for admin login

### 4.2 Google OAuth Flow

When a user signs in with Google:

1. `signIn` callback runs
2. MongoDB connection is opened
3. email is normalized via [`normalizeEmail`](src/features/user/user-admin-emails.js)
4. existing user is checked
5. if `disabled === true`, sign-in is blocked
6. `User` document is upserted with name/image/email
7. guest orders placed in the same browser with that email are claimed
8. if this is a first-time user, a `Notification` document is created for admins

### 4.3 Admin Credentials Flow

Credentials provider is intended for admin login:

- email must match env-configured admin email(s)
- password must match the bcrypt hash in `ADMIN_PASSWORD_HASH`
- returned session user is synthetic (`Raza Admin`)

### 4.4 JWT Callback

The JWT callback performs:

- email normalization
- admin resolution from:
  - env admin list
  - dynamic `Settings.adminEmails` and `Settings.staffMembers` (with their permissions)
- strict session validation against DB:
  - if user disabled, JWT is invalidated
  - if `forceLogoutAt` is newer than token `iat`, JWT is invalidated

### 4.5 Session Callback

Session callback:

- copies normalized email into session
- adds custom `session.user.isAdmin` and `session.user.permissions`

### 4.6 Provider Wiring in React

Client session context is mounted via [`AuthProvider.jsx`](src/components/AuthProvider.jsx), which is a thin `SessionProvider` wrapper.

### 4.7 Route Protection

Two protection layers are in use:

- [`src/proxy.js`](src/proxy.js)
  - redirects unauthenticated/non-admin users away from `/admin`
  - answers `401` on `/api/admin/*` for non-admins
  - rate-limits sensitive public APIs and returns a real 404 for unknown store URLs
- [`user-guards.js`](src/features/user/user-guards.js)
  - `requireAdmin({ permission })`: server-side redirect to `/admin/login`, or to `/admin` without the permission
  - `requireApiAdmin({ permission })`: `401`/`403` JSON for route handlers and server actions

Staff permissions are resolved in [`user-permissions.js`](src/features/user/user-permissions.js), role presets are in [`user-staff-roles.js`](src/features/user/user-staff-roles.js). Only the owner (emails in `ADMIN_EMAIL` / `ADMIN_EMAILS`) may manage admin emails and staff.

## 5. Backend & API Logic

### 5.1 Shared Backend Layers

The backend is split across:

- route handlers in [`src/app/api`](src/app/api)
- server actions in `src/features/<domain>/<domain>-actions.js`
- data reads in `src/features/<domain>/<domain>-queries.js`
- domain helpers next to them, for example:
  - [`order-fulfillment.js`](src/features/order/order-fulfillment.js), [`order-inventory.js`](src/features/order/order-inventory.js)
  - [`user-auth.js`](src/features/user/user-auth.js)
  - [`analytics-server-tracking.js`](src/features/analytics/analytics-server-tracking.js)
- shared helpers in `src/lib`, such as [`mongooseConnect.js`](src/lib/mongooseConnect.js)

### 5.2 Server Actions

Components call these directly. They return `{ success, ... }` or `{ success: false, error }`; the coupon actions, `linkOrdersAction` and `trackGuestOrderAction` use `message` instead of `error`. Access per action is listed in [`docs/API-Routes-and-Models.md`](docs/API-Routes-and-Models.md).

| Feature | File | Actions |
| --- | --- | --- |
| cart | [`cart-actions.js`](src/features/cart/cart-actions.js) | `updateAbandonedCartStatusAction` |
| category | [`category-actions.js`](src/features/category/category-actions.js) | `createCategoryAction`, `updateCategoryAction`, `reorderCategoriesAction`, `deleteCategoryAction` |
| coupon | [`coupon-actions.js`](src/features/coupon/coupon-actions.js) | `validateCouponAction`, `createCouponAction`, `updateCouponAction`, `deleteCouponAction` |
| feedback | [`feedback-actions.js`](src/features/feedback/feedback-actions.js) | `submitFeedbackAction`, `updateFeedbackStatusAction`, `deleteFeedbackAction` |
| home | [`home-actions.js`](src/features/home/home-actions.js) | `updateHomePageAction`, `updateCoverPhotosAction` |
| invoice | [`invoice-actions.js`](src/features/invoice/invoice-actions.js) | create, update, status, trash and bulk actions for invoices, `recordPaymentAction`, manual customer CRUD |
| newsletter | [`newsletter-actions.js`](src/features/newsletter/newsletter-actions.js) | `subscribeToNewsletterAction`, `removeNewsletterSubscriberAction` |
| notification | [`notification-actions.js`](src/features/notification/notification-actions.js) | `markNotificationsReadAction`, `sendTestNotificationAction` |
| order | [`order-actions.js`](src/features/order/order-actions.js) | `submitOrderAction`, `getLastOrderDetailsAction`, `linkOrdersAction`, `trackGuestOrderAction`, `createDraftOrderAction`, `updateOrderAction`, `bulkUpdateOrderStatusAction`, trash, courier, payment, refund and note actions |
| product | [`product-actions.js`](src/features/product/product-actions.js) | `createProductAction`, `updateProductAction`, `patchProductAction`, `deleteProductAction`, `toggleProductLiveAction`, bulk, featured, limited offer, restock, SEO and wishlist actions |
| review | [`review-actions.js`](src/features/review/review-actions.js) | `submitReviewAction`, `submitOrderReviewsAction`, `updateReviewAction` |
| settings | [`settings-actions.js`](src/features/settings/settings-actions.js) | `updateStoreSettingsAction` |
| user | [`user-actions.js`](src/features/user/user-actions.js) | `updateUserSettingsAction`, `updateUserAccessAction`, `addAdminEmailAction`, `removeAdminEmailAction`, `saveStaffMemberAction`, `updateStaffMemberAction`, `removeStaffMemberAction` |
| vendor | [`vendor-actions.js`](src/features/vendor/vendor-actions.js) | `createVendorAction`, `updateVendorAction`, `deleteVendorAction`, `linkVendorProductAction`, `unlinkVendorProductAction` |

Each action checks access itself and handles revalidation after the mutation.

### 5.3 API Endpoints

#### Authentication

| Route | Methods | Auth | Purpose |
| --- | --- | --- | --- |
| `/api/auth/[...nextauth]` | `GET`, `POST` | public | NextAuth entrypoint |

#### Catalog

| Route | Methods | Auth | Purpose |
| --- | --- | --- | --- |
| `/api/products` | `GET` | public | list products (admins also get hidden ones) |
| `/api/products/[id]` | `GET` | public | fetch one product |
| `/api/categories` | `GET` | public | list categories |
| `/api/categories/[id]/products` | `GET` | admin | products for the category showcase picker |
| `/api/search-products` | `GET` | public | live product search suggestions |
| `/api/store-path` | `GET` | public | tells the proxy whether a store URL exists |
| `/api/store-path/products` | `GET` | public | all product slugs, for the proxy |

#### Store Settings & CMS

| Route | Methods | Auth | Purpose |
| --- | --- | --- | --- |
| `/api/settings` | `GET` | public | read sanitized store settings |
| `/api/home-page` | `GET` | public | read the homepage sections |
| `/api/cover-photos` | `GET` | public | read homepage hero slides |

#### Orders, Users, Reviews

| Route | Methods | Auth | Purpose |
| --- | --- | --- | --- |
| `/api/user/settings` | `GET` | session user | fetch current user profile |
| `/api/reviews` | `GET` | public | list reviews for a product |
| `/api/reviews/check-permission` | `GET` | optional session | determine if user can review a product |
| `/api/wishlist` | `GET` | session user | read DB-backed wishlist |
| `/api/cart/sync` | `POST` | public | save the checkout cart as an abandoned cart |
| `/api/courier/track` | `GET` | public | live parcel tracking |

#### Admin APIs

| Route | Methods | Auth | Purpose |
| --- | --- | --- | --- |
| `/api/admin/dashboard` | `GET` | admin | dashboard stats JSON |
| `/api/admin/chart` | `GET` | admin | orders/revenue chart data |
| `/api/admin/reports/sales` | `GET` | admin | sales report (CSV or JSON) |
| `/api/admin/traffic/history` | `GET` | admin | visitor history |
| `/api/admin/notifications` | `GET` | admin | list notifications |
| `/api/admin/products/catalog` | `GET` | admin | product search in admin pickers |
| `/api/admin/products/bulk-import` | `POST` | admin | import products from a file |
| `/api/admin/marketing/limited-offers` | `GET` | admin | limited offers and matching products |
| `/api/admin/coupons/[id]` | `GET` | admin | one coupon |
| `/api/admin/orders` | `GET` | admin | paginated order list |
| `/api/admin/orders/[id]` | `PATCH` | admin | update order status/tracking/COD metadata and log change |
| `/api/admin/courier/search-portal` | `GET` | admin | search bookings in the NOC portal |
| `/api/admin/courier/print-slips` | `GET` | admin | open courier slips |
| `/api/admin/courier/sync-status` | `POST` | admin | refresh courier status |
| `/api/admin/courier/sync-sheet` | `POST` | admin | import a NOC sheet |
| `/api/admin/courier/cancel` | `POST` | admin | cancel a courier booking |
| `/api/admin/abandoned-carts` | `GET` | admin | abandoned carts |
| `/api/admin/invoices` | `GET` | admin | invoice list |
| `/api/admin/invoices/[id]` | `GET` | admin | one invoice |
| `/api/admin/invoices/next-number` | `GET` | admin | take the next invoice number |
| `/api/admin/payments` | `GET` | admin | payments received |
| `/api/admin/manual-customers` | `GET` | admin | manual customer list |
| `/api/admin/manual-customers/search` | `GET` | admin | manual customer search |
| `/api/admin/reviews` | `GET` | admin | latest reviews |
| `/api/admin/users` | `GET` | admin | list recent users |
| `/api/admin/users/[id]/orders` | `GET` | admin | orders of a customer |
| `/api/admin/vendors` | `GET` | admin | vendor list |
| `/api/admin/vendors/search` | `GET` | admin | search products by vendor details |
| `/api/admin/vendors/[id]/products` | `GET` | admin | products of a vendor |
| `/api/admin/feedback` | `GET`, `DELETE` | admin | list feedback, bulk delete |

#### Media, Feeds, Integrations

| Route | Methods | Auth | Purpose |
| --- | --- | --- | --- |
| `/api/cloudinary-sign` | `GET` | session, most folders admin | return Cloudinary signature params |
| `/api/cloudinary-upload` | `POST` | session, most folders admin | server-side upload fallback |
| `/api/images/placeholder` | `POST` | admin | generate blur placeholder |
| `/api/feeds/catalog` | `GET` | public | product catalog feed (JSON) |
| `/api/feeds/catalog.xml` | `GET` | public | product catalog feed (XML) |
| `/api/google-feed` | `GET` | public | Google product feed |
| `/api/tracking/meta` | `POST` | public | Meta CAPI dispatch endpoint |
| `/api/geo` | `GET`, `POST` | public | visitor location, `POST` records the visit |
| `/api/pusher/auth` | `POST` | mixed | Pusher channel authorisation |
| `/facebook-feed.xml` | `GET` | public | XML feed route |

### 5.4 Validation & Error Handling Patterns

Observed patterns across routes and actions:

- auth checks:
  - `getServerSession(authOptions)`
  - `requireAdmin()`, `requireApiAdmin()`
  - `hasPermission(session, permission)`
- DB guard:
  - `await mongooseConnect()`
- input validation:
  - Zod schemas in [`validation.js`](src/lib/validation.js) for orders, reviews and profiles
  - explicit presence checks
  - enum guards
  - numeric coercion with `Number(...)`
  - category existence validation before saving products
  - email normalization
  - phone normalization/fuzzy regex matching
- error responses:
  - `401` unauthorized
  - `403` missing staff permission
  - `400` bad input
  - `404` missing resource
  - `429` too many requests
  - `500` unexpected server failure
  - server actions return `{ success: false, error }` instead
- optimistic UI rollback:
  - wishlist client logic
- cache invalidation after writes:
  - `updateTag`
  - `revalidateTag`
  - `revalidatePath`

### 5.5 Server-Side Tracking (Meta CAPI)

Primary files:

- [`src/features/analytics/analytics-server-tracking.js`](src/features/analytics/analytics-server-tracking.js)
- [`src/app/api/tracking/meta/route.js`](src/app/api/tracking/meta/route.js)
- [`src/features/analytics/analytics-client-tracking.js`](src/features/analytics/analytics-client-tracking.js)

#### Settings dependency

Tracking only runs if:

- `trackingEnabled === true`
- Meta settings exist (environment variables take precedence):
  - `facebookPixelId`
  - `facebookConversionsApiToken`

#### Payload construction

`sendMetaEvent(...)` builds:

- `event_name`
- `event_time`
- `event_id`
- `action_source: 'website'`
- `event_source_url`
- `user_data`
- `custom_data`
- `test_event_code` when configured

#### User data hashing and enrichment

`sanitizeUserData(...)` includes:

- `em`: SHA-256 hashed email
- `ph`: SHA-256 hashed normalized phone
- `external_id`: SHA-256 hashed external id
- `client_ip_address`
- `client_user_agent`
- `fbp`
- `fbc`

#### Meta handshake

Requests are sent to:

- `https://graph.facebook.com/v20.0/{pixelId}/events?access_token=...`

The route returns Meta response payloads back to the caller for debugging.

#### Event coverage

Browser + CAPI tracking currently exists for:

- `PageView`
- `ViewContent`
- `Search`
- `AddToWishlist`
- `AddToCart`
- `InitiateCheckout`
- `Purchase`

Purchase also has a dedicated server dispatch in `sendPurchaseTrackingEvents(...)`.

### 5.6 TikTok Tracking

`analytics-server-tracking.js` also includes TikTok server event dispatch for purchase:

- uses `tiktokPixelId`
- uses `tiktokAccessToken`
- sends to TikTok business API

Browser TikTok script bootstrap is injected in [`TrackingScripts.jsx`](src/features/analytics/components/TrackingScripts.jsx).

## 6. Frontend & UX Architecture

### 6.1 Global Providers & Data Flow

Storefront provider tree from [`src/app/layout.js`](src/app/layout.js) and [`src/app/(store)/layout.js`](src/app/(store)/layout.js):

1. `SessionProvider`
2. `CartProvider`
3. `WishlistProvider`
4. `StoreShell` with navbar/footer/cart drawer

### 6.2 Cart State

Defined in [`src/features/cart/providers/CartContext.jsx`](src/features/cart/providers/CartContext.jsx)

State:

- `cart[]`
- `isInitialized`
- `activeCategory`
- `isCartOpen`
- `isSidebarOpen`

Persistence:

- stored in `localStorage` key `china_unique_items_cart_v2`

Core actions:

- `addToCart`
- `removeFromCart`
- `updateQuantity`
- `replaceCart`
- `clearCart`
- `openCart`
- `openSidebar`
- setters for UI state

Cross-system effect:

- `addToCart()` now triggers `AddToCart` browser + CAPI tracking through [`trackAddToCartEvent`](src/features/analytics/analytics-client-tracking.js)

### 6.3 Wishlist State

Defined in [`src/features/product/providers/WishlistContext.jsx`](src/features/product/providers/WishlistContext.jsx), as a small store read with `useSyncExternalStore`

State:

- `items[]`
- `ids[]`
- `isLoading`
- derived `wishlistCount`

Persistence model:

- guest IDs stored in `china_unique_guest_wishlist`
- guest item snapshots stored in `china_unique_guest_wishlist_items`
- signed-in users load from `/api/wishlist` and change it with `addToWishlistAction` / `removeFromWishlistAction`

Hydration behavior:

- the server snapshot is empty
- the guest snapshot is read from `localStorage` in the browser
- this avoids SSR/client mismatch

Auth behavior:

- guests can persist locally
- on sign-in, guest IDs are merged into DB via `mergeWishlistAction`

### 6.4 User Profile State

No global user profile store exists.

Profile data flows through:

- `next-auth` session
- `/api/user/settings` (read) and `updateUserSettingsAction` (write)
- checkout/order linking actions

The user profile is therefore server-backed and fetched on demand rather than maintained in a dedicated global context.

### 6.5 Layout Composition

`LayoutWrapper.jsx` is the storefront shell:

- navbar
- page content slot
- footer, with the newsletter form on the homepage
- cart drawer, loaded on demand through `StoreDeferredChrome.jsx`

Dynamic settings consumed there:

- `storeName`
- `whatsappNumber`
- `facebookPageUrl`
- `instagramUrl`

### 6.6 Responsive Breakpoints

Tailwind defaults are in effect:

- `sm = 640px`
- `md = 768px`
- `lg = 1024px`
- `xl = 1280px`

Observed responsive rules:

#### Cart Drawer

In [`CartDrawer.jsx`](src/features/cart/components/CartDrawer.jsx):

- mobile default:
  - `w-full`
  - `min-w-0`
  - `max-w-none`
- desktop from `md`:
  - `25vw`, at least `400px`

Result:

- below `768px`, cart drawer is full-screen width
- `768px+`, it becomes a constrained side drawer

#### Mobile Menu / Sidebar

In [`NavbarMobileMenu.jsx`](src/components/NavbarMobileMenu.jsx):

- mobile default:
  - `w-[85vw]`
  - `max-w-sm`
- from `sm`: `22rem`
- from `md`: `md:w-[min(76vw,22rem)]`

#### Product Grid

In [`ProductsInfiniteGrid.jsx`](src/features/product/components/ProductsInfiniteGrid.jsx), default view:

- mobile: `grid-cols-2`
- tablet: `sm:grid-cols-3`
- desktop: `lg:grid-cols-4`

#### Hero Assets

In [`HeroSlider.jsx`](src/features/home/components/HeroSlider.jsx):

- `<768`: mobile asset
- `768+`: desktop asset

### 6.7 Animation Engine

There is no Framer Motion in the current implementation.

The animation system is CSS-first and component-local:

- custom keyframes in [`theme.css`](src/app/theme.css)
- `tw-animate-css`
- Base UI dialog/sheet transition data attributes
- CSS transitions using carefully scoped properties

Important animation patterns:

- hero slider fade transitions:
  - `.hero-fade-slide`
- cart item removal:
  - grid row collapse
  - opacity fade
  - horizontal translate
  - short 180ms exit to reduce jank on low-end devices
- navbar search open/close:
  - `grid-template-rows`
  - `opacity`
  - `filter`
- product hover states:
  - image scale
  - reveal wishlist button on desktop hover
- toast entry/exit/progress:
  - custom keyframes
- announcement marquee:
  - infinite CSS transform loop
- page content fades in after its skeleton (`store-fade`)

Performance-oriented choices:

- frequent use of `will-change`
- short transition windows
- transform/opacity over layout-heavy animation where possible
- no heavy animation library bundle

### 6.8 Search Experience

Search occurs in multiple surfaces:

- navbar search
- mobile search overlay
- products page toolbar

Patterns:

- 250ms debounce
- suggestion fetches via `/api/search-products`
- final navigation to `/products?search=...`
- `Search` tracking event fired on submit

### 6.9 Product Discovery Components

Key storefront components:

- [`HeroSlider.jsx`](src/features/home/components/HeroSlider.jsx)
- [`HomeCategoriesGrid.jsx`](src/features/home/components/HomeCategoriesGrid.jsx)
- [`CategoryProductSlider.jsx`](src/features/category/components/CategoryProductSlider.jsx)
- [`ProductCard.jsx`](src/features/product/components/ProductCard.jsx)
- [`ProductActions.jsx`](src/features/product/components/ProductActions.jsx)
- [`ProductGallery.jsx`](src/features/product/components/ProductGallery.jsx)
- [`ProductReviewsClient.jsx`](src/features/review/components/ProductReviewsClient.jsx)

## 7. Admin Engine & CMS

### 7.1 Admin Shell

[`AdminLayoutShell.jsx`](src/components/admin/AdminLayoutShell.jsx) provides:

- sticky top bar
- desktop sidebar
- mobile admin sheet navigation
- notification center
- user avatar/dropdown

### 7.2 Dashboard

Dashboard page at [`src/app/admin/page.js`](src/app/admin/page.js), built from widgets in [`src/features/dashboard/components/admin`](src/features/dashboard/components/admin) that load independently

Capabilities:

- total orders
- total revenue
- total products
- total customers
- daily confirmed orders
- recent orders
- shortcut to add product

There is also a separate JSON dashboard route at `/api/admin/dashboard`.

### 7.3 Product Management

Admin products page and forms provide:

- list, filter, sort, paginate products
- create product
- edit product
- delete product
- live/draft toggle
- stock status toggle
- discount dialog
- marketing flags:
  - `isNewArrival`
  - `isBestSelling`
- review inspection dialog

### 7.4 Category Management

Capabilities:

- create/edit/delete categories
- image assignment
- blur placeholder handling
- ordering via `sortOrder`
- enabled/disabled visibility
- homepage visibility via `showOnHome`

### 7.5 Orders Management

Admin orders tools include:

- paginated order table
- search and status filtering
- date-range filtering
- order detail page
- quick status updates
- courier/tracking updates
- COD/manual amount editing
- order logs
- export selected orders to:
  - Excel
  - PDF
- monthly sales report export

### 7.6 Shipping Management

Admin shipping page manages:

- Karachi delivery fee
- outside Karachi delivery fee
- free shipping threshold

These values are stored in the `Settings` singleton.

### 7.7 Cover Photos / Homepage CMS

Admin cover photos page manages homepage hero slides:

- desktop image
- tablet image
- mobile image
- alt text
- ordering

The homepage sections themselves are edited on `/admin/home-page`.

### 7.8 Settings CMS

The admin settings pages (`/admin/settings`, `/admin/store-setup`, `/admin/website/*`, `/admin/marketing/social`, `/admin/roles/access`) manage:

- store identity
- support email
- business address
- WhatsApp number
- Facebook page URL
- Instagram URL
- tracking toggle
- Meta Pixel ID
- Meta CAPI token
- Meta Test Event code
- TikTok pixel/access token
- announcement bar toggle/text
- dynamic admin emails and staff members (owner only)

### 7.9 Users Management

Admin users page supports:

- switch between:
  - registered users
  - customers aggregated from order history
- search/filter/pagination
- disable user
- re-enable user
- force logout
- deep-link highlighting from admin notifications

### 7.10 Reviews Management

Admin review tooling supports:

- list reviews
- search
- summary metrics
- approve or reject reviews
- feature up to 10 reviews on the homepage
- delete reviews
- deep-link highlighting

### 7.11 Newsletter

`/admin/newsletter` lists the addresses collected by the homepage form (newest first) and lets staff with `viewCustomers` remove them.

## 8. Deployment, Environment, and Security

### 8.1 Environment Variables

Observed from code references:

- `MONGODB_URI`
- `NEXTAUTH_SECRET`
- `NEXTAUTH_URL`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `ADMIN_EMAIL`
- `ADMIN_EMAILS`
- `ADMIN_PASSWORD_HASH`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `RESEND_API_KEY`
- `EMAIL_FROM`
- `GEMINI_API_KEY`
- `PUSHER_APP_ID`, `PUSHER_SECRET`, `NEXT_PUBLIC_PUSHER_KEY`, `NEXT_PUBLIC_PUSHER_CLUSTER`
- `NOC_PORTAL_1_USERNAME`, `NOC_PORTAL_1_PASSWORD`, `NOC_PORTAL_1_SIGNATURE` (and `NOC_PORTAL_2_*`)
- `META_CONVERSIONS_API_ACCESS_TOKEN`, `META_PIXEL_ID`
- `NEXT_PUBLIC_SITE_URL`

### 8.2 Vercel / Hosting Posture

Observed indicators:

- no `vercel.json` present
- project is fully compatible with Vercel’s default Next.js deployment flow
- root metadata references `https://www.chinauniquestore.com`

Current deployment assumption:

- standard Vercel build using `next build`
- runtime env vars configured in hosting dashboard

### 8.3 Security Controls in Code

Implemented:

- admin route guarding via `proxy.js`
- session-based admin authorization with staff permissions
- security headers and CSP in `next.config.mjs`
- rate limiting on public APIs and actions (in memory, per server instance)
- Zod schemas for customer input
- disabled-user sign-in blocking
- forced logout via JWT invalidation
- server-side secret usage for:
  - OAuth secrets
  - Mongo URI
  - Cloudinary signing
  - Resend API key
  - Meta/TikTok server tracking
- normalized email/phone handling
- redirect-based protection for sensitive pages

Not observed in repository config:

- CSRF customization beyond NextAuth and Server Action defaults
- formal audit logging outside order logs

### 8.4 Media & Upload Security

Cloudinary signing route exists:

- `/api/cloudinary-sign`

Uploads use signed parameters rather than public unsigned upload presets. Allowed folders are listed in [`cloudinaryFolders.js`](src/lib/cloudinaryFolders.js): customers may only upload review images.

## 9. Version Control & Workflow

### 9.1 Current Observed Workflow

Observed from repository state:

- default branch is `main`
- no GitHub Actions workflow files were surfaced in the root scan
- no branch policy/config files were observed in repo root

Current practical workflow appears to be:

- local development on `main`
- direct commits
- direct push to `origin/main`

### 9.2 Operational Recommendation

For long-term maintainability, the current codebase would benefit from:

- feature branches instead of direct `main` pushes
- pull request review
- CI for lint/build smoke tests
- environment template documentation
- migration/change log for schema-impacting edits

## 10. Notable Architectural Characteristics

### 10.1 Strengths

- one folder per domain, with reads, writes and cache tags side by side
- clear storefront/admin separation
- MongoDB schemas are easy to extend
- provider stack is now stable
- guest + authenticated wishlist flows coexist
- tracking now supports both browser pixel and CAPI
- responsive mobile drawers are intentionally full-screen

### 10.2 Current Tradeoffs

- admin validation is mostly manual instead of schema-driven
- a few writes still use route handlers (uploads, imports, courier sync, `PATCH /api/admin/orders/[id]`)
- settings are singleton-document driven rather than per-domain config modules
- direct `main` pushes raise release risk

### 10.3 Important Implementation Notes

- wishlist persistence is dual-mode:
  - guest localStorage
  - signed-in MongoDB sync
- cart is client-local; at checkout a copy is saved as an abandoned cart
- orders are linked to users primarily through normalized email and fuzzy phone reconciliation
- animations are CSS-driven, not Framer Motion
- homepage/category sliders use native scrolling plus CSS enhancements rather than a single centralized carousel engine

## 11. File Index for Core Systems

### App & Layout

- [`src/app/layout.js`](src/app/layout.js)
- [`src/app/(store)/layout.js`](src/app/(store)/layout.js)
- [`src/app/admin/layout.js`](src/app/admin/layout.js)

### Data & DB

- [`src/features`](src/features): `<domain>-queries.js`, `<domain>-actions.js`, `<domain>-cache.js`
- [`src/lib/mongooseConnect.js`](src/lib/mongooseConnect.js)
- [`src/models`](src/models)

### Auth & Access

- [`src/features/user/user-auth.js`](src/features/user/user-auth.js)
- [`src/features/user/user-guards.js`](src/features/user/user-guards.js)
- [`src/features/user/user-permissions.js`](src/features/user/user-permissions.js)
- [`src/proxy.js`](src/proxy.js)

### State

- [`src/features/cart/providers/CartContext.jsx`](src/features/cart/providers/CartContext.jsx)
- [`src/features/product/providers/WishlistContext.jsx`](src/features/product/providers/WishlistContext.jsx)

### Tracking

- [`src/features/analytics/components/TrackingScripts.jsx`](src/features/analytics/components/TrackingScripts.jsx)
- [`src/features/analytics/components/TrackingPageView.jsx`](src/features/analytics/components/TrackingPageView.jsx)
- [`src/features/product/components/ProductViewTracking.jsx`](src/features/product/components/ProductViewTracking.jsx)
- [`src/features/analytics/analytics-client-tracking.js`](src/features/analytics/analytics-client-tracking.js)
- [`src/features/analytics/analytics-server-tracking.js`](src/features/analytics/analytics-server-tracking.js)
- [`src/app/api/tracking/meta/route.js`](src/app/api/tracking/meta/route.js)

### Admin

- [`src/app/admin`](src/app/admin)
- [`src/app/api/admin`](src/app/api/admin)
- [`src/components/admin`](src/components/admin)
- `src/features/<domain>/components/admin`

### Storefront UX

- [`src/components/StoreShell.jsx`](src/components/StoreShell.jsx)
- [`src/components/LayoutWrapper.jsx`](src/components/LayoutWrapper.jsx)
- [`src/components/Navbar.jsx`](src/components/Navbar.jsx)
- [`src/features/cart/components/CartDrawer.jsx`](src/features/cart/components/CartDrawer.jsx)
- [`src/features/product/components/ProductCard.jsx`](src/features/product/components/ProductCard.jsx)
- [`src/features/product/components/ProductActions.jsx`](src/features/product/components/ProductActions.jsx)
- [`src/app/globals.css`](src/app/globals.css), [`src/app/theme.css`](src/app/theme.css)

---

This manual documents the repository as observed in the current codebase state on December 23, 2026. It is intended to be used as the base technical reference for future onboarding, refactoring, and release planning.
