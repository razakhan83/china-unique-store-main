# China Unique: runtime architecture

What runs where, and which outside services the store talks to. For the code structure, see [Architecture.md](../Architecture.md).

```mermaid
flowchart LR
  customers["Customers<br/>Browser"]
  google["Google Identity<br/>OAuth 2.0"]

  subgraph browser["Browser"]
    storefront["Storefront<br/>App Router (store)"]
    admin["Admin console<br/>/admin"]
  end

  subgraph server["Trusted Next.js server"]
    nextauth["NextAuth<br/>Google + credentials, JWT"]
    app["App runtime<br/>RSC, actions, /api"]
    proxy["Edge proxy<br/>rate limit, admin check"]
  end

  subgraph data["Data plane"]
    mongodb[("MongoDB<br/>Mongoose")]
  end

  cloudinary["Cloudinary<br/>signing + CDN"]
  pusher["Pusher<br/>presence"]
  ads["Meta / TikTok<br/>pixels + Meta CAPI"]
  gemini["Google Gemini<br/>admin SEO"]
  whatsapp["WhatsApp<br/>wa.me links"]
  resend["Resend<br/>order email"]
  noc["NOC Express<br/>shipnoc API"]

  customers ==>|HTTPS| storefront
  storefront ==>|RSC / actions| app
  app ==>|Mongoose| mongodb
  storefront -->|session| nextauth
  google -->|OAuth| nextauth
  admin -->|/admin| proxy
  proxy -->|admin JWT| app
  app -->|sign| cloudinary
  storefront -.->|CDN / upload| cloudinary
  storefront -.->|visitor presence| pusher
  app -.->|channel auth| pusher
  storefront -.->|pixels| ads
  app -.->|CAPI| ads
  storefront -.->|wa.me| whatsapp
  app -.->|"after() email"| resend
  app -.->|admin SEO| gemini
  app -.->|book / track| noc
```

Thick lines are the main store path. Dotted lines go to outside services.

## Main flows

| Flow | Path | Notes |
|---|---|---|
| Store request | Customers → Storefront → App → MongoDB | Server components for browsing; `submitOrderAction` places the order |
| Identity | Google → NextAuth → Storefront / Admin | Google OAuth or admin credentials, kept in a JWT. The proxy guards `/admin` |
| Media and presence | Storefront + App → Cloudinary, Pusher | The app signs uploads; the browser loads images from the Cloudinary CDN |
| Mail, ads, chat, AI | App → Resend, Meta CAPI, Gemini | Pixels and `wa.me` links run in the browser |
| Fulfillment | Admin → Proxy → App → NOC, MongoDB | Books and tracks courier parcels |

## Where each part lives

| Part | Source |
|---|---|
| Storefront | `src/app/(store)/layout.js`, `src/features/cart/providers/CartContext.jsx` |
| Admin console | `src/app/admin/layout.js`, `src/features/user/user-guards.js` |
| Edge proxy | `src/proxy.js` |
| NextAuth | `src/features/user/user-auth.js`, `src/app/api/auth/[...nextauth]/route.js` |
| App runtime | `src/features/<domain>/<domain>-queries.js` (reads), `src/features/<domain>/<domain>-actions.js` (writes) |
| MongoDB | `src/lib/mongooseConnect.js`, `src/models/` |
| Cloudinary | `src/app/api/cloudinary-sign/route.js`, `src/lib/cloudinaryImage.js` |
| Pusher | `src/features/analytics/hooks/use-visitor-tracker.js`, `src/app/api/pusher/auth/route.js` |
| Meta / TikTok | `src/features/analytics/components/TrackingScripts.jsx`, `src/features/analytics/analytics-server-tracking.js` |
| Google Gemini | `src/features/product/product-seo-generator.js` |
| WhatsApp | `src/lib/whatsapp.js` |
| Resend | `src/lib/email.js`, `src/features/order/order-email-templates.js` |
| NOC Express | `src/features/order/order-courier.js` |

## Good to know

- Images come straight from the Cloudinary CDN, not the Vercel image optimizer.
- Shoppers pay by cash on delivery or bank transfer. There is no online card payment.
- `public/sw.js` only removes an old service worker and its caches.
