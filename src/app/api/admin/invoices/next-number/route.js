import { hasPermission } from '@/features/user/user-permissions';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/features/user/user-auth';
import { getNextInvoiceNumberAction } from '@/features/invoice/invoice-actions';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!hasPermission(session, 'viewOrders')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const result = await getNextInvoiceNumberAction();
    if (!result.success) return NextResponse.json({ error: result.error }, { status: 500 });
    return NextResponse.json({ nextNumber: result.nextNumber });
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to fetch next invoice number' }, { status: 500 });
  }
}
