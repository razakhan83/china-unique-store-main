import { NextResponse } from 'next/server';
import { syncAbandonedCart } from '@/features/cart/cart-sync';

export async function POST(req) {
  try {
    const { body, status } = await syncAbandonedCart(await req.json());
    return NextResponse.json(body, { status });
  } catch (error) {
    console.error('Cart sync error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
