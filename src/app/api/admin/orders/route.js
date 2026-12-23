import { NextResponse } from 'next/server';
import { requireApiAdmin } from '@/features/user/user-guards';
import { getOrderList } from '@/features/order/order-queries';

export async function GET(request) {
  try {
    const auth = await requireApiAdmin({ requireRealAdmin: true, permission: 'viewOrders' });
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));
    const { orders, total } = await getOrderList({ page, limit });

    return NextResponse.json({
      success: true,
      orders,
      total,
      page,
      limit,
    });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
