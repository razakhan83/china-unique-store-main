import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { getDashboardApiData } from '@/features/dashboard/dashboard-queries';
import { authOptions } from '@/features/user/user-auth';

export async function GET(request) {
  try {
    void request.headers.get('host');
    const session = await getServerSession(authOptions);
    if (!session || !session.user?.isAdmin) {
      return NextResponse.json({ success: false, message: 'Unauthorized Access' }, { status: 401 });
    }

    return NextResponse.json({ success: true, data: await getDashboardApiData() });
  } catch (error) {
    if (error?.digest === 'NEXT_PRERENDER_INTERRUPTED') {
      throw error;
    }
    console.error('Dashboard API Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
