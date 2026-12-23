import { NextResponse } from 'next/server';
import { getAdminSession } from '@/features/user/user-guards';
import { hasPermission } from '@/features/user/user-permissions';
import { getCustomerOrders } from '@/features/user/user-queries';

export async function GET(req, context) {
  try {
    const session = await getAdminSession();
    if (!hasPermission(session, 'viewCustomers')) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ success: false, error: 'User ID is required' }, { status: 400 });
    }

    return NextResponse.json({ success: true, data: await getCustomerOrders(decodeURIComponent(id)) });
  } catch (error) {
    console.error('[API] Error fetching customer orders:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch customer orders' },
      { status: 500 }
    );
  }
}
