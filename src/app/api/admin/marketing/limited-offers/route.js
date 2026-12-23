import { NextResponse } from 'next/server';

import { getLimitedOffers, searchLimitedOffers } from '@/features/product/product-queries';
import { requireApiAdmin } from '@/features/user/user-guards';

/** The chosen offers, and with ?q= the flash-sale products matching it. */
export async function GET(request) {
  const auth = await requireApiAdmin({ permission: 'viewProducts' });
  if (auth.error) return auth.error;

  const query = String(new URL(request.url).searchParams.get('q') || '').trim();
  const [offers, matches] = await Promise.all([getLimitedOffers(), searchLimitedOffers(query)]);
  return NextResponse.json({ success: true, ...offers, matches });
}
