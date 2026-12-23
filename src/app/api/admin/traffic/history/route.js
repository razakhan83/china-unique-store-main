import { NextResponse } from 'next/server';
import { EMPTY_TRAFFIC_HISTORY, getTrafficHistory } from '@/features/analytics/analytics-queries';
import { requireApiAdmin } from '@/features/user/user-guards';

export async function GET() {
  try {
    const auth = await requireApiAdmin({ permission: 'viewReports' });
    if (auth.error) return auth.error;

    return NextResponse.json({ success: true, stats: await getTrafficHistory() });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to retrieve traffic history',
        stats: EMPTY_TRAFFIC_HISTORY,
      },
      { status: 500 }
    );
  }
}
