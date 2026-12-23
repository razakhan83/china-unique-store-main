import { NextResponse } from 'next/server';
import { getStoreProductSlugs } from '@/features/product/product-queries';

// Built ahead of time and served from the CDN, so proxy.js can check product links quickly.
export async function GET() {
  return NextResponse.json({ slugs: await getStoreProductSlugs() });
}
