import { connection, NextResponse } from 'next/server';
import { getReviewPermission } from '@/features/review/review-permission';

export async function GET(req) {
  await connection();
  try {
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get('productId');

    if (!productId) {
      return NextResponse.json({ success: false, error: 'Product ID is required' }, { status: 400 });
    }

    return NextResponse.json(await getReviewPermission({
      productId,
      orderId: searchParams.get('orderId'),
      secureToken: searchParams.get('secureToken'),
      guestOrders: searchParams.get('guestOrders'),
    }));
  } catch (error) {
    console.error('Check review permission error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
