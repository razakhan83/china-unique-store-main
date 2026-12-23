import { NextResponse } from 'next/server';
import { cancelCourierBooking } from '@/features/order/order-courier-parcels';
import { requireApiAdmin } from '@/features/user/user-guards';

export async function POST(request) {
  const auth = await requireApiAdmin({ mutation: true, permission: 'editOrders' });
  if (auth.error) return auth.error;

  try {
    const { orderId, trackingNumber, portalKey } = await request.json();
    const { body, status } = await cancelCourierBooking({ orderId, trackingNumber, portalKey });
    return NextResponse.json(body, { status });
  } catch (error) {
    console.error('Error cancelling NOC parcel:', error);
    return NextResponse.json(
      { success: false, error: 'Server error cancelling NOC parcel' },
      { status: 500 }
    );
  }
}
