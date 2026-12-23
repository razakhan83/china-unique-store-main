import { connection, NextResponse } from 'next/server';
import { searchAbandonedCarts } from '@/features/cart/cart-queries';
import { requireApiAdmin } from '@/features/user/user-guards';

export async function GET(req) {
  await connection(); // Outside the try, so the build does not log it as an error.
  try {
    const auth = await requireApiAdmin({ requireRealAdmin: true, permission: 'viewOrders' });
    if (auth.error) return auth.error;

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') || 'all';
    const search = searchParams.get('search') || '';

    const carts = await searchAbandonedCarts({ status, search });

    return NextResponse.json({
      success: true,
      data: carts,
    });
  } catch (error) {
    console.error('Failed to fetch abandoned carts:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch abandoned carts' }, { status: 500 });
  }
}
