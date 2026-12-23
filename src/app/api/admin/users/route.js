import { NextResponse } from 'next/server';
import { requireApiAdmin } from '@/features/user/user-guards';
import { getRecentUsers } from '@/features/user/user-queries';

export async function GET() {
  try {
    const auth = await requireApiAdmin({ permission: 'viewCustomers' });
    if (auth.error) return auth.error;

    return NextResponse.json({ success: true, data: await getRecentUsers() });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
