import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';

import { loadPayments } from '@/features/invoice/invoice-queries';
import { authOptions } from '@/features/user/user-auth';
import { hasPermission } from '@/features/user/user-permissions';

export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!hasPermission(session, 'viewOrders')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const invoiceId = searchParams.get('invoiceId');
    const limit = parseInt(searchParams.get('limit') || '50', 10);

    return NextResponse.json({ payments: await loadPayments({ invoiceId, limit }) });
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to fetch payments' }, { status: 500 });
  }
}
