import { NextResponse } from 'next/server';

import { searchAdminCatalog } from '@/features/product/product-queries';
import { requireApiAdmin } from '@/features/user/user-guards';

/** Live product search in the admin product pickers. */
export async function GET(request) {
  const auth = await requireApiAdmin({ permission: 'viewProducts' });
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(request.url);
    const query = String(searchParams.get('q') || '').trim();
    const limit = Math.min(80, Math.max(1, Number(searchParams.get('limit')) || 40));

    return NextResponse.json({ success: true, products: await searchAdminCatalog({ query, limit }) });
  } catch (error) {
    console.error('Admin catalog error:', error);
    return NextResponse.json({ success: false, error: 'Failed to load catalog' }, { status: 500 });
  }
}
