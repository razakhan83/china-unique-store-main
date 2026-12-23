import { connection, NextResponse } from 'next/server';
import { getRecentNotifications } from '@/features/notification/notification-queries';
import { requireApiAdmin } from '@/features/user/user-guards';

// Polled by the admin notification bell.
export async function GET() {
  await connection(); // Outside the try, so the build does not log it as an error.
  try {
    const auth = await requireApiAdmin();
    if (auth.error) return auth.error;

    return NextResponse.json({ success: true, data: await getRecentNotifications() });
  } catch (error) {
    console.error('Admin notifications GET error:', error);
    return NextResponse.json({ success: false, error: 'Failed to load notifications' }, { status: 500 });
  }
}
