import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';

import { getCouponById } from '@/features/coupon/coupon-queries';
import { authOptions } from '@/features/user/user-auth';
import { hasPermission } from '@/features/user/user-permissions';

export async function GET(req, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!hasPermission(session, 'viewProducts')) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const coupon = await getCouponById(id);
    if (!coupon) {
      return NextResponse.json({ success: false, message: 'Coupon not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, coupon });
  } catch (error) {
    console.error('Error fetching coupon:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
