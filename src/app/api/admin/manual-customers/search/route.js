import { NextResponse } from 'next/server';

import { searchManualCustomers } from '@/features/invoice/invoice-queries';
import { requireApiAdmin } from '@/features/user/user-guards';

export async function GET(req) {
  try {
    const auth = await requireApiAdmin({ requireRealAdmin: true, permission: 'viewCustomers' });
    if (auth.error) return auth.error;

    const { searchParams } = new URL(req.url);
    return NextResponse.json({ customers: await searchManualCustomers(searchParams.get('q')) });
  } catch (error) {
    if (error?.digest?.startsWith('NEXT_') || error?.digest === 'HANGING_PROMISE_REJECTION') {
      throw error;
    }
    console.error('Manual customer search error:', error);
    return NextResponse.json(
      { error: 'Failed to search manual customers' },
      { status: 500 }
    );
  }
}
