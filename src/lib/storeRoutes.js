/**
 * Top-level store URLs that have their own folder under src/app.
 * proxy.js answers any other single-segment URL with a 404 unless a custom page or a
 * redirect uses it, so add new top-level pages here, and to the matcher in proxy.js.
 */
export const STATIC_STORE_SLUGS = new Set([
  'about-us',
  'admin',
  'api',
  'auth',
  'cart',
  'categories',
  'checkout',
  'contact',
  'contact-us',
  'faq',
  'faqs',
  'icon',
  'orders',
  'privacy',
  'privacy-policy',
  'products',
  'refund-policy',
  'search',
  'settings',
  'shipping-policy',
  'terms',
  'terms-of-service',
  'wishlist',
]);

export function isStaticStoreSlug(slug) {
  return STATIC_STORE_SLUGS.has(String(slug || '').toLowerCase().trim());
}

export function findUrlRedirect(urlRedirects, slug) {
  const normalizedSlug = String(slug || '').toLowerCase().trim();
  return (Array.isArray(urlRedirects) ? urlRedirects : []).find((entry) => {
    if (entry.isEnabled === false) return false;
    const source = String(entry.sourcePath || '').trim().toLowerCase().replace(/^\/+/, '');
    return source === normalizedSlug;
  });
}
