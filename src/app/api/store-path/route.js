import { NextResponse } from 'next/server';
import { getProductBySlug } from '@/features/product/product-queries';
import { getStoreCustomPageBySlug, getStoreSettings } from '@/features/settings/settings-queries';
import { findUrlRedirect } from '@/lib/storeRoutes';

// Tells proxy.js whether a store URL exists. Uses the same cached lookups as the pages.
export async function GET(request) {
  const { searchParams } = request.nextUrl;
  const slug = searchParams.get('slug') || '';

  if (searchParams.get('type') === 'product') {
    return NextResponse.json({ exists: Boolean(await getProductBySlug(slug)) });
  }

  const [page, settings] = await Promise.all([getStoreCustomPageBySlug(slug), getStoreSettings()]);
  const exists =
    Boolean(page && page.isEnabled !== false) ||
    Boolean(findUrlRedirect(settings?.urlRedirects, slug)?.targetPath);

  return NextResponse.json({ exists });
}
