import { NextResponse } from 'next/server';
import { syncCourierStatus } from '@/features/order/order-courier-sync';
import { requireApiAdmin } from '@/features/user/user-guards';

export async function POST(request) {
  const auth = await requireApiAdmin({ mutation: true, permission: 'editOrders' });
  if (auth.error) return auth.error;

  try {
    const { orderIds } = await request.json();
    const { body, status } = await syncCourierStatus(orderIds);
    return NextResponse.json(body, { status });
  } catch (error) {
    if (error?.digest?.startsWith('NEXT_') || error?.digest === 'HANGING_PROMISE_REJECTION') {
      throw error;
    }
    console.error('Error syncing NOC courier status:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Server error syncing courier status' },
      { status: 500 }
    );
  }
}
