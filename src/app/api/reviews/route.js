import { NextResponse } from 'next/server';
import { getLiveApprovedReviews } from '@/features/review/review-queries';

// GET reviews for a specific product
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get('productId');

    if (!productId) {
      return NextResponse.json({ success: false, error: 'Product ID is required' }, { status: 400 });
    }

    return NextResponse.json({ success: true, data: await getLiveApprovedReviews(productId) });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
