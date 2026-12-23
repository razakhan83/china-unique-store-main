# API Routes and Models

**Part of:** [[Index]] · **See also:** [[Architecture]], [[Flows-and-Workflows]]

---

## Database Models (Mongoose Schemas)

All models live in `src/models/`. Every model uses the hot-reload-safe registration guard. See [[Architecture#Pattern-5-Hot-Reload-Safe-Model-Registration]].

---

### Model: `Product`
**File:** `src/models/Product.js`

| Field | Type | Notes |
|---|---|---|
| `Name` | String (req, max 200) | PascalCase (legacy) |
| `Description` | String | HTML rich text |
| `shortDescription` | String | Plain text excerpt |
| `seoTitle` | String (max 70) | Google search title |
| `seoDescription` | String (max 320) | Google search snippet |
| `seoKeywords` | String (max 250) | Comma-separated |
| `seoCanonicalUrl` | String | Override canonical |
| `Price` | Number (req) | Base price in PKR |
| `compareAtPrice` | Number | Strike-through price |
| `discountPercentage` | Number (0–100) | Admin-set discount % |
| `isDiscounted` | Boolean | Drives `discountedPrice` display |
| `discountedPrice` | Number | Pre-calculated from % |
| `Images` | `[ProductImageSchema]` | Array of { url, publicId, blurDataURL } |
| `Category` | `[ObjectId]` → `Category` | Multi-category support |
| `vendors` | `[ProductVendorSchema]` | Sourcing vendor snapshots |
| `stockQuantity` | Number (min 0) | Decremented on order |
| `StockStatus` | Enum: In Stock / Out of Stock | Auto-managed |
| `slug` | String (unique) | URL identifier |
| `showOnStore` | Boolean | Visibility toggle |
| `isNewArrival` | Boolean | Home section filter |
| `isBestSelling` | Boolean | Home section filter |
| `createdAt` / `updatedAt` | Date | Auto timestamps |

**Indexes:** `showOnStore+createdAt`, `showOnStore+Category+createdAt`, `showOnStore+slug`, `showOnStore+isDiscounted+createdAt`, `showOnStore+isNewArrival+createdAt`, `showOnStore+isBestSelling+createdAt`, `vendors.name`, `vendors.vendorId`

**Sub-schemas:**
- `ProductImageSchema`: `{ url, blurDataURL, publicId }` — `_id: false`
- `ProductVendorSchema`: `{ vendorId→Vendor, name, shopNumber, phone, whatsappNumber, email, address, vendorProductName, vendorPrice }` — embedded snapshot at time of product creation

---

### Model: `Order`
**File:** `src/models/Order.js`

| Field | Type | Notes |
|---|---|---|
| `orderId` | String (req, unique) | `ORD-${timestamp36}${random3}` |
| `secureToken` | String | UUID for guest order lookup |
| `customerEmail` | String | nullable for anonymous orders |
| `customerName` | String (req) | |
| `customerPhone` | String | |
| `customerAddress` | String | |
| `customerCity` | String | |
| `landmark` | String | Delivery landmark |
| `paymentMethod` | Enum | COD or bank deposit, see `src/features/order/order-payment.js` |
| `paymentStatus` | Enum | Values in `src/features/order/order-payment.js` |
| `weight` | Number | Default 2 (kg, for shipping) |
| `itemType` | String | Default 'Mix' |
| `orderQuantity` | Number | Total item count |
| `items` | Array | Embedded order items |
| `items[].productId` | String | Slug or ObjectId |
| `items[].name` | String | Snapshot at order time |
| `items[].price` | Number | Resolved price at order time |
| `items[].quantity` | Number | |
| `items[].image` | String | First product image URL |
| `items[].isReviewed` | Boolean | Prevents duplicate reviews |
| `items[].sourcingVendors` | Array | Full vendor snapshot per item |
| `totalAmount` | Number (req) | After discounts + shipping |
| `shippingAmount` | Number | |
| `discountAmount` | Number | Coupon discount applied |
| `couponCode` | String | Applied coupon code |
| `status` | Enum (7 statuses) | See `src/features/order/order-status.js` |
| `courierName` | String | |
| `trackingNumber` | String | |
| `notes` | String | Customer notes |
| `sourceTag` | String | UTM/source attribution |
| `isDraft` | Boolean | Draft orders |
| `isDeleted` | Boolean | Soft delete |
| `deletedAt` | Date | For TTL index |
| `createdAt` / `updatedAt` | Date | |

**Indexes:** `createdAt`, `status+createdAt`, `customerEmail+createdAt`, `secureToken`, `status+customerEmail+items.productId+createdAt`

**TTL index:** `deletedAt` expires after 50 days when `isDeleted: true`

**Order status pipeline:**
```
Order Confirmed → In Process → Packed → Shipped → Out For Delivery → Delivered
                                                                    ↓
                                                                 Returned
```

---

### Model: `User`
**File:** `src/models/User.js`

| Field | Type | Notes |
|---|---|---|
| `name` | String (req) | From Google OAuth |
| `email` | String (req, unique) | Normalized lowercase |
| `image` | String | Google avatar URL |
| `phone` | String | Set at first checkout |
| `city` | String | |
| `address` | String | |
| `landmark` | String | |
| `disabled` | Boolean | Admin ban flag |
| `forceLogoutAt` | Date | Force JWT invalidation |
| `wishlist` | [String] | Array of product slugs/IDs |
| `createdAt` / `updatedAt` | Date | |

**Indexes:** `disabled+createdAt`, `createdAt`

---

### Model: `Category`
**File:** `src/models/Category.js`

| Field | Type | Notes |
|---|---|---|
| `name` | String (req, unique) | Display name |
| `slug` | String (unique) | URL segment |
| `image` | String | Category icon URL |
| `imagePublicId` | String | Cloudinary public ID |
| `blurDataURL` | String | Base64 blur placeholder |
| `sortOrder` | Number | Admin ordering |
| `isEnabled` | Boolean | Visibility |
| `showOnHome` | Boolean | Appears in home carousel |

**Indexes:** `sortOrder+name`, `isEnabled+showOnHome+sortOrder+name`

---

### Model: `Coupon`
**File:** `src/models/Coupon.js`

| Field | Type | Notes |
|---|---|---|
| `code` | String (req, unique, uppercase) | User-entered code |
| `description` | String | Internal notes |
| `discountType` | Enum: percentage / fixed_amount / free_shipping | |
| `discountValue` | Number | % or PKR amount |
| `minOrderAmount` | Number | Minimum cart subtotal |
| `usageLimitPerCoupon` | Number (null = unlimited) | Total redemptions allowed |
| `usageLimitPerUser` | Number (default 1) | Per-user redemptions |
| `usedCount` | Number | Incremented on use |
| `startDate` | Date (req) | Validity window |
| `endDate` | Date (req) | |
| `isActive` | Boolean | Admin toggle |

---

### Model: `Vendor`
**File:** `src/models/Vendor.js`

| Field | Type | Notes |
|---|---|---|
| `name` | String (req, max 120) | Supplier name |
| `shopNumber` | String | Physical shop ID |
| `phone` | String | |
| `whatsappNumber` | String | |
| `email` | String | |
| `address` | String | |

**Index:** `name`

> **Relationship:** Vendors are linked to products via `Product.vendors[].vendorId`. At checkout, `buildOrderItemsWithSourcing()` resolves the live vendor data and **embeds a snapshot** into `Order.items[].sourcingVendors` so sourcing info is preserved even if the vendor record changes later.

---

### Model: `Review`
**File:** `src/models/Review.js`

| Field | Type | Notes |
|---|---|---|
| `productId` | ObjectId → Product (req) | |
| `userId` | ObjectId → User (req) | |
| `userName` | String (req) | Snapshot from session |
| `rating` | Number (1–5, req) | |
| `comment` | String | |
| `status` | Enum: Pending / Approved / Rejected | Default Pending, an admin moderates |
| `isApproved` | Boolean (default false) | Legacy field, kept in step with `status` |
| `showOnHome` | Boolean | Featured on Home (max 10) |

**Indexes:** `productId+isApproved+createdAt`, `userId+createdAt`, `createdAt`

> **Note:** `Order.items[].isReviewed` is set to `true` after a review is submitted for that item, preventing duplicate reviews from the same order.

---

### Model: `Notification`
**File:** `src/models/Notification.js`

| Field | Type | Notes |
|---|---|---|
| `type` | Enum: order / review / user | |
| `message` | String (req) | Display text |
| `link` | String (req) | Deep link in admin panel |
| `isRead` | Boolean | |
| `metadata.id` | String | orderId / productId / userId |
| `metadata.userName` | String | |
| `metadata.rating` | Number | For review notifications |

**Indexes:** `isRead+createdAt`, `type+createdAt`

---

### Model: `Settings` (Singleton)
**File:** `src/models/Settings.js`

One document, keyed by `singletonKey: 'site-settings'`.

| Group | Fields |
|---|---|
| General | `storeName`, `supportEmail`, `businessAddress` |
| Branding | `lightLogoUrl`, `darkLogoUrl`, `faviconUrl`, `faviconSizePx`, `logoScalePercent`, `emailLogoScalePercent`, `invoiceLogoScalePercent` |
| Social | `whatsappNumber`, `facebookPageUrl`, `instagramUrl` |
| Tracking | `trackingEnabled`, `facebookPixelId`, `facebookConversionsApiToken`, `facebookTestEventCode`, `tiktokPixelId`, `tiktokAccessToken` |
| Shipping | `karachiDeliveryFee`, `outsideKarachiDeliveryFee`, `freeShippingThreshold` |
| Announcement | `announcementBarEnabled`, `announcementBarText`, `announcementBarMessages[]` |
| Payment | `codEnabled`, `bankDepositEnabled`, `bankDepositAccountDetails`, `taxEnabled`, `taxRatePercent` |
| Access | `adminEmails[]`, `staffMembers[]` (role + permissions), `guestModeEnabled` (no longer used) |
| Navigation | `navigationMenuItems[]`, `urlRedirects[]` |
| Offers | `limitedOfferProductIds[]` |
| Layout | `homepageSectionOrder[]` |
| Pages | `customPages[]` (slug, title, label, description, content, seoTitle, seoDescription, isEnabled, showInFooter, sortOrder) |

---

### Model: `HomePage` (Singleton)
**File:** `src/models/HomePage.js`

One document, keyed by `singletonKey: 'storefront-home-page'`. Section types and collections are defined in `src/features/home/home-sections.js`.

| Field | Type | Notes |
|---|---|---|
| `sections[]` | `[HomePageSectionSchema]` | Ordered array of sections |
| `sections[].id` | String | Unique section ID |
| `sections[].type` | Enum | HeroSlider, ProductBanner, ProductCollection, etc. |
| `sections[].order` | Number | Sort position |
| `sections[].isEnabled` | Boolean | Visibility |
| `sections[].title` | String | Section heading |
| `sections[].collectionKey` | Enum | featured / new-arrivals / best-sellers / special-offers / top-rated |
| `sections[].productLimit` | Number (1–24) | Products to show |
| `sections[].slides[]` | HeroSlideSchema | Hero carousel slides |
| `sections[].desktopImages[]` | BannerImageSchema | Desktop banner images |
| `sections[].carouselBanners[]` | BannerImageSchema | Carousel banners |

---

### Model: `OrderLog`
**File:** `src/models/OrderLog.js`

Append-only audit trail for order changes. Linked to Order by `orderId` (ObjectId).

---

### Model: `StockRequest`
**File:** `src/models/StockRequest.js`

| Field | Type | Notes |
|---|---|---|
| `productId` | ObjectId → Product | |
| `productSlug` | String | |
| `productName` | String | |
| `whatsappNumber` | String | Customer contact |
| `email` | String | |
| `status` | Enum: pending / contacted / closed | |
| `source` | String | Where submitted from |

---

### Model: `CoverPhoto`
**File:** `src/models/CoverPhoto.js`

Hero slides edited on `/admin/cover-photos`. One document, keyed by `singletonKey: 'home-cover-photos'`.

---

### Model: `NewsletterSubscriber`
**File:** `src/models/NewsletterSubscriber.js`

| Field | Type | Notes |
|---|---|---|
| `email` | String (req, unique, lowercase, max 254) | |
| `createdAt` / `updatedAt` | Date | |

**Index:** `createdAt`

---

### Other Models

| Model | File | Purpose |
|---|---|---|
| `AbandonedCart` | `src/models/AbandonedCart.js` | Carts left at checkout, deleted after 30 days |
| `Counter` | `src/models/Counter.js` | Atomic invoice and payment numbers |
| `DailyTraffic` | `src/models/DailyTraffic.js` | Visits per day and city |
| `Feedback` | `src/models/Feedback.js` | Website feedback from visitors |
| `Invoice` | `src/models/Invoice.js` | Invoices, linked to orders, with trash |
| `ManualCustomer` | `src/models/ManualCustomer.js` | Customers added by admins |
| `Payment` | `src/models/Payment.js` | Payments received against invoices |

---

## API Route Handlers

All route handlers are in `src/app/api/`. They are thin: check auth (if admin), parse params, call a function from `src/features/<domain>/`, return JSON. Almost all are reads. Writes are Server Actions, see [Server Actions](#server-actions).

### Public API Routes

| Route | Method | Description |
|---|---|---|
| `/api/auth/[...nextauth]` | GET/POST | NextAuth OAuth handlers |
| `/api/products` | GET | Paginated product search (admins also get hidden products) |
| `/api/products/[id]` | GET | Single product by ID/slug |
| `/api/categories` | GET | All categories, sorted |
| `/api/categories/[id]/products` | GET | Products for the category showcase picker (requires `viewProducts`) |
| `/api/search-products` | GET | Search box: suggestions (`?suggest=1`) and matches (`?q=`) |
| `/api/settings` | GET | Public store settings |
| `/api/home-page` | GET | HomePage sections |
| `/api/cover-photos` | GET | Hero images |
| `/api/reviews` | GET | Approved reviews of a product |
| `/api/reviews/check-permission` | GET | Whether the visitor may review a product |
| `/api/wishlist` | GET | Saved wishlist (requires session) |
| `/api/user/settings` | GET | User profile (requires session) |
| `/api/cart/sync` | POST | Saves the checkout cart as an abandoned cart |
| `/api/courier/track` | GET | Live parcel tracking (rate-limited) |
| `/api/geo` | GET/POST | Visitor location; POST also records the visit |
| `/api/pusher/auth` | POST | Pusher channel authorisation |
| `/api/tracking/meta` | POST | Meta CAPI relay (rate-limited) |
| `/api/cloudinary-sign` | GET | Upload signature (session required; most folders are admin-only) |
| `/api/cloudinary-upload` | POST | Server-side upload, fallback for the direct upload |
| `/api/images/placeholder` | POST | Blur data URL generator (requires `editProducts`) |
| `/api/feeds/catalog` | GET | Product feed as JSON |
| `/api/feeds/catalog.xml` | GET | Product feed as XML |
| `/api/google-feed` | GET | Google product feed (XML) |
| `/api/store-path` | GET | Tells `src/proxy.js` whether a store URL exists |
| `/api/store-path/products` | GET | All product slugs, for `src/proxy.js` |

The Facebook feed is served outside `/api`, at `/facebook-feed.xml` (`src/app/facebook-feed.xml/route.js`).

### Admin API Routes

`src/proxy.js` rejects non-admins on every `/api/admin/*` request. Each handler then checks the staff permission below with `requireApiAdmin()` or `hasPermission()`.

| Route | Method | Permission | Description |
|---|---|---|---|
| `/api/admin/dashboard` | GET | any admin | KPI summary stats |
| `/api/admin/chart` | GET | `viewReports` | Revenue/orders time-series data |
| `/api/admin/reports/sales` | GET | `viewReports` | Sales report (CSV or JSON) |
| `/api/admin/traffic/history` | GET | `viewReports` | Visitor history |
| `/api/admin/products/catalog` | GET | `viewProducts` | Product search in admin pickers |
| `/api/admin/products/bulk-import` | POST | `editProducts` | Import products from a file |
| `/api/admin/marketing/limited-offers` | GET | `viewProducts` | Limited offers and matching products |
| `/api/admin/coupons/[id]` | GET | `viewProducts` | One coupon |
| `/api/admin/reviews` | GET | `viewProducts` | Latest reviews |
| `/api/admin/vendors` | GET | `viewProducts` | Vendor list |
| `/api/admin/vendors/search` | GET | `viewProducts` | Search products by vendor details |
| `/api/admin/vendors/[id]/products` | GET | `editProducts` | Products of a vendor |
| `/api/admin/orders` | GET | `viewOrders` | Paginated order list |
| `/api/admin/orders/[id]` | PATCH | `editOrders` | Update status, courier and COD fields |
| `/api/admin/courier/search-portal` | GET | `viewOrders` | Search bookings in the NOC portal |
| `/api/admin/courier/print-slips` | GET | `viewOrders` | Open the courier slips of selected orders |
| `/api/admin/courier/sync-status` | POST | `editOrders` | Refresh courier status |
| `/api/admin/courier/sync-sheet` | POST | `editOrders` | Import a NOC sheet |
| `/api/admin/courier/cancel` | POST | `editOrders` | Cancel a courier booking |
| `/api/admin/abandoned-carts` | GET | `viewOrders` | Abandoned carts |
| `/api/admin/invoices` | GET | `viewOrders` | Invoice list |
| `/api/admin/invoices/[id]` | GET | `viewOrders` | One invoice |
| `/api/admin/invoices/next-number` | GET | `editOrders` | Takes the next invoice number |
| `/api/admin/payments` | GET | `viewOrders` | Payments received |
| `/api/admin/manual-customers` | GET | `viewCustomers` | Manual customer list |
| `/api/admin/manual-customers/search` | GET | `viewCustomers` | Manual customer search |
| `/api/admin/users` | GET | `viewCustomers` | Recent users |
| `/api/admin/users/[id]/orders` | GET | `viewCustomers` | Orders of a customer |
| `/api/admin/feedback` | GET/DELETE | `viewCustomers` | List feedback; bulk delete |
| `/api/admin/notifications` | GET | any admin | Polled by the notification bell |

---

## Server Actions

Writes live in `src/features/<domain>/<domain>-actions.js`. Components import and call them directly. They return `{ success: true, ... }` or `{ success: false, error }`; the coupon actions, `linkOrdersAction` and `trackGuestOrderAction` use `message` instead of `error`.

### cart — `src/features/cart/cart-actions.js`

| Action | Access | Purpose |
|---|---|---|
| `updateAbandonedCartStatusAction` | `editOrders` | Change an abandoned cart's status |

### category — `src/features/category/category-actions.js`

| Action | Access | Purpose |
|---|---|---|
| `createCategoryAction`, `updateCategoryAction`, `deleteCategoryAction` | `editProducts` | Category CRUD |
| `reorderCategoriesAction` | `editProducts` | Save the order |

### coupon — `src/features/coupon/coupon-actions.js`

| Action | Access | Purpose |
|---|---|---|
| `validateCouponAction` | public | Check a code at checkout |
| `createCouponAction`, `updateCouponAction`, `deleteCouponAction` | `editProducts` | Coupon CRUD |

### feedback — `src/features/feedback/feedback-actions.js`

| Action | Access | Purpose |
|---|---|---|
| `submitFeedbackAction` | public, rate-limited | Send website feedback |
| `updateFeedbackStatusAction`, `deleteFeedbackAction` | `viewCustomers` | Moderate feedback |

### home — `src/features/home/home-actions.js`

| Action | Access | Purpose |
|---|---|---|
| `updateHomePageAction` | `editProducts` | Save the homepage sections |
| `updateCoverPhotosAction` | `editProducts` | Save the hero slides |

### invoice — `src/features/invoice/invoice-actions.js`

| Action | Access | Purpose |
|---|---|---|
| `getCustomerPreviousBalanceAction` | `viewOrders` | Reads used by the invoice screens |
| `getNextInvoiceNumberAction` | `editOrders` | Take the next number |
| `createInvoiceAction`, `updateInvoiceAction`, `updateInvoiceStatusAction`, `bulkMarkInvoicesSentAction` | `editOrders` | Create and change invoices |
| `deleteInvoiceAction`, `restoreInvoiceAction`, `bulkDeleteInvoicesAction`, `bulkRestoreInvoicesAction`, `emptyInvoiceTrashAction` | `editOrders` | Trash |
| `recordPaymentAction` | `editOrders` | Record a payment |
| `quickCreateDraftProductAction` | `editOrders` | Add a draft product from the invoice form |
| `createManualCustomerAction`, `updateManualCustomerAction`, `deleteManualCustomerAction` | `viewCustomers` | Manual customer CRUD |

### newsletter — `src/features/newsletter/newsletter-actions.js`

| Action | Access | Purpose |
|---|---|---|
| `subscribeToNewsletterAction` | public, rate-limited | Save an email address |
| `removeNewsletterSubscriberAction` | `viewCustomers` | Remove a subscriber |

### notification — `src/features/notification/notification-actions.js`

| Action | Access | Purpose |
|---|---|---|
| `markNotificationsReadAction` | any admin | Mark one or all as read |
| `sendTestNotificationAction` | `manageSettings` | Send a test of a message template |

### order — `src/features/order/order-actions.js`

| Action | Access | Purpose |
|---|---|---|
| `submitOrderAction` | public, rate-limited | Place an order |
| `trackGuestOrderAction` | public | Find an order by order ID + phone |
| `getLastOrderDetailsAction`, `linkOrdersAction` | session | Prefill checkout; link guest orders |
| `createDraftOrderAction`, `updateOrderAction`, `bulkUpdateOrderStatusAction` | `editOrders` | Create and change orders |
| `deleteOrderAction`, `bulkDeleteOrdersAction`, `restoreOrderAction`, `hardDeleteOrderAction`, `emptyTrashAction` | `editOrders` | Trash |
| `markBankPaymentReceivedAction`, `refundOrderAction` | `editOrders` | Payments and refunds |
| `bookCourierAction`, `linkCourierParcelAction` | `editOrders` | NOC courier |
| `addOrderNoteAction` | `editOrders` | Internal note |

### product — `src/features/product/product-actions.js`

| Action | Access | Purpose |
|---|---|---|
| `fetchMoreProductsAction` | public | Next page of the catalog |
| `requestRestockAction` | public | "Notify me" request |
| `addToWishlistAction`, `removeFromWishlistAction`, `mergeWishlistAction` | session | Wishlist |
| `getProductDetailsAction` | `viewProducts` | One product for quick view |
| `createProductAction`, `updateProductAction`, `patchProductAction`, `cloneProductAction`, `deleteProductAction` | `editProducts` | Product CRUD |
| `toggleProductLiveAction` | `editProducts` | Visibility |
| `bulkUpdateProductsAction`, `bulkEditProductsAction` | `editProducts` | Bulk changes |
| `saveFeaturedOrderAction`, `updateLimitedOffersAction` | `editProducts` | Featured products and limited offers |
| `updateStockRequestStatus` | `editProducts` | Restock request status |
| `generateProductSeoAction` | `editProducts` | Gemini AI SEO generator |

### review — `src/features/review/review-actions.js`

| Action | Access | Purpose |
|---|---|---|
| `submitReviewAction`, `submitOrderReviewsAction` | session or guest order token, rate-limited | Review delivered products |
| `updateReviewAction` | `editProducts` | Moderation |

### settings — `src/features/settings/settings-actions.js`

| Action | Access | Purpose |
|---|---|---|
| `updateStoreSettingsAction` | `manageSettings` | Used by every admin settings form |

### user — `src/features/user/user-actions.js`

| Action | Access | Purpose |
|---|---|---|
| `updateUserSettingsAction` | session | Save the shopper's own profile |
| `updateUserAccessAction` | `viewCustomers` | Disable, enable or force logout |
| `addAdminEmailAction`, `removeAdminEmailAction` | owner only | Admin emails |
| `saveStaffMemberAction`, `updateStaffMemberAction`, `removeStaffMemberAction` | owner only | Staff members |

"Owner only" means an email listed in `ADMIN_EMAIL` or `ADMIN_EMAILS`.

### vendor — `src/features/vendor/vendor-actions.js`

| Action | Access | Purpose |
|---|---|---|
| `createVendorAction`, `updateVendorAction`, `deleteVendorAction` | `editProducts` | Vendor CRUD |
| `linkVendorProductAction`, `unlinkVendorProductAction` | `editProducts` | Link products to a vendor |

---

## Store Pages (Route Map)

Files are relative to `src/app/`.

| URL Pattern | File | Type | Description |
|---|---|---|---|
| `/` | `(store)/page.js` | RSC | Home page |
| `/products` | `(store)/(shop)/products/(catalog)/page.js` | RSC | Product catalog |
| `/products/[id]` | `(store)/(shop)/products/[id]/page.jsx` | RSC | Product detail |
| `/search` | `(store)/(shop)/search/page.js` | RSC | Search results |
| `/categories` | `(store)/(content)/categories/page.js` | RSC | All categories |
| `/cart` | `(store)/(content)/cart/page.js` | RSC | Cart |
| `/checkout` | `(store)/(checkout-shell)/checkout/page.js` | RSC | Checkout form |
| `/orders` | `(store)/(content)/orders/(list)/page.js` | RSC | My orders / guest tracking |
| `/orders/[id]` | `(store)/(content)/orders/[id]/page.js` | RSC | Order detail |
| `/wishlist` | `(store)/(content)/wishlist/page.js` | RSC | Wishlist |
| `/settings` | `(store)/(content)/settings/page.js` | RSC | User account settings |
| `/auth/signin` | `auth/signin/page.js` | RSC | Sign-in page |
| `/[slug]` | `(store)/(content)/[slug]/page.js` | RSC | Custom pages and URL redirects |
| `/about-us` | `(store)/(content)/about-us/page.js` | RSC | Settings customPage |
| `/privacy-policy` | `(store)/(content)/privacy-policy/page.js` | RSC | Settings customPage |
| `/refund-policy` | `(store)/(content)/refund-policy/page.js` | RSC | Settings customPage |
| `/shipping-policy` | `(store)/(content)/shipping-policy/page.js` | RSC | Settings customPage |
| `/terms-of-service` | `(store)/(content)/terms-of-service/page.js` | RSC | Settings customPage |
| `/faq` | `(store)/(content)/faq/page.jsx` | RSC | FAQ |
| `/contact-us` | `(store)/(content)/contact-us/page.jsx` | RSC | Contact details |
| `/contact`, `/faqs`, `/privacy`, `/terms` | `(store)/(content)/` | Redirect | → the pages above |

---

## Admin Pages (Route Map)

Files are relative to `src/app/`.

| URL Pattern | File | Description |
|---|---|---|
| `/admin` | `admin/page.js` | Dashboard with KPIs + chart |
| `/admin/login` | `(admin-login)/admin/login/page.js` | Admin login form |
| `/admin/live-traffic` | `admin/live-traffic/page.jsx` | Live visitors |
| `/admin/products` | `admin/products/page.js` | Product list + management |
| `/admin/products/add` | `admin/products/add/page.js` | New product |
| `/admin/products/edit/[id]` | `admin/products/edit/[id]/page.js` | Edit product |
| `/admin/categories` | `admin/categories/page.js` | Category CRUD |
| `/admin/vendors` | `admin/vendors/page.js` | Vendor CRUD |
| `/admin/reviews` | `admin/reviews/page.js` | Review moderation |
| `/admin/restock-requests` | `admin/restock-requests/page.js` | Stock requests |
| `/admin/top-performing-products` | `admin/top-performing-products/page.js` | Product performance |
| `/admin/orders` | `admin/orders/page.js` | Order list + filters |
| `/admin/orders/[id]` | `admin/orders/[id]/page.js` | Order detail |
| `/admin/abandoned-carts` | `admin/abandoned-carts/page.js` | Abandoned carts |
| `/admin/invoices` | `admin/invoices/page.js` | Invoice list |
| `/admin/invoices/new` | `admin/invoices/new/page.js` | New invoice |
| `/admin/invoices/[id]` | `admin/invoices/[id]/page.js` | Invoice view |
| `/admin/invoices/[id]/edit` | `admin/invoices/[id]/edit/page.js` | Edit invoice |
| `/admin/payments` | `admin/payments/page.js` | Payments received |
| `/admin/users` | `admin/users/page.js` | User management |
| `/admin/users/[id]` | `admin/users/[id]/page.js` | Customer detail |
| `/admin/manual-customers` | `admin/manual-customers/page.js` | Manual customers |
| `/admin/feedback` | `admin/feedback/page.js` | Website feedback |
| `/admin/newsletter` | `admin/newsletter/page.js` | Newsletter subscribers |
| `/admin/notifications` | `admin/notifications/page.jsx` | Notification history |
| `/admin/marketing/coupons` | `admin/marketing/coupons/page.js` | Coupons (`create` and `edit/[id]` below it) |
| `/admin/marketing/campaigns` | `admin/marketing/campaigns/page.js` | Special offers |
| `/admin/marketing/featured` | `admin/marketing/featured/page.js` | Featured products |
| `/admin/marketing/limited-offers` | `admin/marketing/limited-offers/page.js` | Limited time offers |
| `/admin/marketing/social` | `admin/marketing/social/page.js` | Social links + tracking |
| `/admin/home-page` | `admin/home-page/page.js` | DnD homepage builder |
| `/admin/cover-photos` | `admin/cover-photos/page.js` | Hero slides |
| `/admin/custom-pages` | `admin/custom-pages/page.js` | Custom page editor |
| `/admin/website/general` | `admin/website/general/page.js` | General information |
| `/admin/website/navigation` | `admin/website/navigation/page.js` | Menu + URL redirects |
| `/admin/store-setup` | `admin/store-setup/page.js` | Store branding |
| `/admin/settings` | `admin/settings/page.js` | Store settings (`payment`, `whatsapp`, `email`, `dark-mode` below it) |
| `/admin/shipping` | `admin/shipping/page.js` | Shipping rates |
| `/admin/roles/access` | `admin/roles/access/page.js` | Admin emails and staff |

---

## Key Components Reference

### Store-Facing Components

Paths are relative to `src/`.

| Component | Purpose |
|---|---|
| `components/StoreShell.jsx` | Cached store frame: loads categories + settings |
| `components/LayoutWrapper.jsx` | Navbar + Footer shell |
| `components/Navbar.jsx` | Desktop + mobile navigation, search, cart, user menu |
| `components/MobileBottomNav.jsx` | Mobile app-like bottom navigation |
| `features/cart/components/CartDrawer.jsx` | Slide-out cart |
| `features/cart/providers/CartContext.jsx` | Cart state provider (3 split contexts) |
| `features/checkout/components/CheckoutClient.jsx` | Checkout form with pricing + coupon |
| `features/product/components/ProductCard.jsx` | Product grid card |
| `features/product/components/ProductsInfiniteGrid.jsx` | Catalog grid with infinite scroll |
| `features/product/components/ProductActions.jsx` | Add to cart and stock request on product page |
| `features/product/components/ProductGallery.jsx` | Embla carousel image viewer |
| `features/product/components/SearchField.jsx` | Search input |
| `features/product/providers/WishlistContext.jsx` | Wishlist state + DB sync provider |
| `features/home/components/HomeSections.jsx` | Loads and renders the homepage sections |
| `features/home/components/HeroSlider.jsx` | Hero banner with autoplay |
| `features/newsletter/components/NewsletterForm.jsx` | Newsletter sign-up on the homepage |
| `features/review/components/ReviewModal.jsx` | Product review submission form |
| `features/user/components/GoogleSignInButton.jsx` | Google sign-in |
| `features/analytics/components/TrackingScripts.jsx` | fbq + ttq pixel injection |

### Admin-Specific Components

| Component | Purpose |
|---|---|
| `components/admin/AdminShell.jsx` | Loads session + settings for the admin frame |
| `components/admin/AdminLayoutShell.jsx` | Sidebar nav, responsive admin chrome |
| `features/notification/components/admin/AdminNotificationCenter.jsx` | Bell icon + notification dropdown |
| `features/dashboard/components/admin/DashboardChart.jsx` | Recharts area chart |
| `features/home/components/admin/HomePageBuilderClient.jsx` | DnD section builder (dnd-kit) |
| `features/order/components/admin/AdminOrdersClient.jsx` | Order list, filters and bulk actions |
| `features/product/components/admin/ProductForm.jsx` | Add/edit product form |
| `features/product/components/admin/ProductQuickViewDialog.jsx` | Inline product edit dialog |

---

*Back to: [[Index]] · [[Architecture]] · [[Flows-and-Workflows]]*
