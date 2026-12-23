import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { getOrdersChart } from '@/features/dashboard/dashboard-queries';
import { authOptions } from '@/features/user/user-auth';
import { hasPermission } from '@/features/user/user-permissions';

export async function GET(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!hasPermission(session, 'viewReports')) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const data = await getOrdersChart(searchParams.get('period') || 'weekly', {
      from: searchParams.get('from'),
      to: searchParams.get('to'),
    });

    return NextResponse.json({ success: true, data });
  } catch (error) {
    if (error?.digest?.startsWith('NEXT_') || error?.digest === 'HANGING_PROMISE_REJECTION') {
      throw error;
    }
    console.error('Chart API Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
