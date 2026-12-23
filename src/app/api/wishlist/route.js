import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';

import { getWishlist } from '@/features/product/product-queries';
import { authOptions } from '@/features/user/user-auth';

/** Loaded by WishlistContext in the background. Changes go through the wishlist actions. */
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  return NextResponse.json({ success: true, data: await getWishlist(session.user.email) });
}
