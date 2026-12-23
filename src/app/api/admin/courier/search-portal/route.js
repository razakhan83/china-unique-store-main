import { NextResponse } from 'next/server';
import { searchNocPortal } from '@/features/order/order-courier-parcels';
import { requireApiAdmin } from '@/features/user/user-guards';

export async function GET(request) {
  const auth = await requireApiAdmin({ requireRealAdmin: true, permission: 'viewOrders' });
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(request.url);
    const { body, status } = await searchNocPortal({
      orderIdParam: searchParams.get('orderId') || '',
      queryPhone: searchParams.get('phone') || '',
      queryName: searchParams.get('name') || '',
      queryCity: searchParams.get('city') || '',
      portalKey: searchParams.get('portalKey') || 'all',
    });
    return NextResponse.json(body, { status });
  } catch (error) {
    console.error('Error searching NOC portal bookings:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to search NOC portal' },
      { status: 500 }
    );
  }
}
