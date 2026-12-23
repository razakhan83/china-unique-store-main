import { connection, NextResponse } from 'next/server';

import { loadManualCustomers } from '@/features/invoice/invoice-queries';
import { requireApiAdmin } from '@/features/user/user-guards';

export async function GET(req) {
  await connection(); // Outside the try, so the build does not log it as an error.
  try {
    const auth = await requireApiAdmin({ requireRealAdmin: true, permission: 'viewCustomers' });
    if (auth.error) return auth.error;

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || '';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '12', 10);

    return NextResponse.json(await loadManualCustomers({ page, limit, search }));
  } catch (error) {
    console.error('Fetch manual customers error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch manual customers' },
      { status: 500 }
    );
  }
}
