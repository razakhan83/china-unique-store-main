import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { normalizeEmail, isAdminEmail } from "@/features/user/user-admin-emails";
import { checkRateLimit } from "@/lib/rateLimit";
import { isStaticStoreSlug } from "@/lib/storeRoutes";

const RATE_LIMITED_PATHS = [
  "/api/reviews",
  "/api/cart/sync",
  "/api/tracking",
  "/api/courier/track",
  "/api/geo",
  "/api/auth/callback/credentials",
];

// Pages stream with Cache Components, so their status is already 200 by the time notFound()
// runs. Unknown store URLs are therefore caught here, before rendering starts.
const KNOWN_PATH_TTL_MS = 5 * 60 * 1000;
const MAX_KNOWN_PATHS = 5000;
const knownPaths = new Map();
const productList = { slugs: new Set(), freshUntil: 0, loading: null };

function getStorePathLookup(pathname) {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 2 && segments[0] === "products") {
    return { type: "product", slug: segments[1] };
  }
  if (segments.length === 1 && !isStaticStoreSlug(segments[0])) {
    return { type: "page", slug: segments[0] };
  }
  return null;
}

async function loadProductList(origin) {
  try {
    const response = await fetch(new URL("/api/store-path/products", origin), { signal: AbortSignal.timeout(5000) });
    if (response.ok) productList.slugs = new Set((await response.json()).slugs);
  } catch {
    // Keep the old list. Products not on it are checked one by one below.
  }
  productList.freshUntil = Date.now() + KNOWN_PATH_TTL_MS;
  productList.loading = null;
}

// One small list answers for every product, instead of one request per product.
async function isListedProduct(origin, slug) {
  if (productList.freshUntil <= Date.now()) {
    productList.loading ??= loadProductList(origin);
    // Only the very first visit waits. Later the old list is used while a new one loads.
    if (productList.freshUntil === 0) await productList.loading;
  }
  return productList.slugs.has(slug);
}

async function isMissingStorePath(request, pathname, lookup) {
  if (knownPaths.get(pathname) > Date.now()) return false;
  if (lookup.type === "product" && (await isListedProduct(request.nextUrl.origin, lookup.slug))) return false;

  try {
    const url = new URL("/api/store-path", request.nextUrl.origin);
    url.searchParams.set("type", lookup.type);
    url.searchParams.set("slug", lookup.slug);
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) return false;

    const { exists } = await response.json();
    // Only hits are remembered, so a page added later is found right away.
    if (exists) {
      if (knownPaths.size >= MAX_KNOWN_PATHS) knownPaths.clear();
      knownPaths.set(pathname, Date.now() + KNOWN_PATH_TTL_MS);
    }
    return exists === false;
  } catch {
    return false; // If the check fails, let the page decide.
  }
}

export async function proxy(request) {
  const { pathname } = request.nextUrl;

  const storePath = getStorePathLookup(pathname);
  if (storePath) {
    // No route matches this path, so Next.js renders app/not-found with a real 404 status.
    return (await isMissingStorePath(request, pathname, storePath))
      ? NextResponse.rewrite(new URL("/_missing/page", request.url))
      : NextResponse.next();
  }

  // 1. Rate Limiting for sensitive public APIs
  const isRateLimitedPath = RATE_LIMITED_PATHS.some((path) => pathname.startsWith(path));
  if (isRateLimitedPath) {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "anonymous";

    const pathKey = pathname.split("/")[2] || "api";
    const limit = pathname.startsWith("/api/geo") ? 40 : 20;
    const { allowed, remaining, resetInSeconds } = checkRateLimit(`${pathKey}_${ip}`, { limit, windowMs: 60000 });

    if (!allowed) {
      return NextResponse.json(
        {
          success: false,
          error: "Too many requests. Please slow down and try again shortly.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(resetInSeconds),
            "X-RateLimit-Limit": String(limit),
            "X-RateLimit-Remaining": String(remaining),
          },
        }
      );
    }
  }

  // 2. Admin Route Protection
  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
  const normalizedEmail = normalizeEmail(token?.email);
  const isRealAdmin = !token?.isDemo && (Boolean(token?.isAdmin) || isAdminEmail(normalizedEmail));

  if (pathname.startsWith("/api/admin")) {
    if (!token || !isRealAdmin) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    if (!token || !isRealAdmin) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin",
    "/admin/((?!login).*)",
    "/api/reviews/:path*",
    "/api/cart/sync/:path*",
    "/api/tracking/:path*",
    "/api/courier/track/:path*",
    "/api/geo/:path*",
    "/api/admin/:path*",
    "/api/auth/callback/credentials",
    "/products/:slug",
    // Single-segment store URLs without a file extension. The fixed store pages are left out, so
    // they come straight from the CDN. Keep them in step with STATIC_STORE_SLUGS in lib/storeRoutes.js.
    "/((?!api|_next|admin|(?:about-us|auth|cart|categories|checkout|contact|contact-us|faq|faqs|icon|orders|privacy|privacy-policy|products|refund-policy|search|settings|shipping-policy|terms|terms-of-service|wishlist)(?:[/.]|$))[^/.]+)",
  ],
};
