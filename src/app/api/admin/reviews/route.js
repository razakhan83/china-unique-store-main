import { connection, NextResponse } from 'next/server';
import { getLatestAdminReviews } from '@/features/review/review-queries';
import { requireApiAdmin } from '@/features/user/user-guards';

export async function GET() {
  await connection(); // Outside the try, so the build does not log it as an error.
  try {
    const auth = await requireApiAdmin({ permission: 'viewProducts' });
    if (auth.error) return auth.error;

    return NextResponse.json({ success: true, data: await getLatestAdminReviews() });
  } catch (error) {
    console.error('Admin reviews GET error:', error);
    return NextResponse.json({ success: false, error: 'Failed to load reviews' }, { status: 500 });
  }
}
