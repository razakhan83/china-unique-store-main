import { connection, NextResponse } from 'next/server';
import { requireApiAdmin } from '@/features/user/user-guards';
import { loadInvoices } from '@/features/invoice/invoice-queries';

export async function GET(request) {
  await connection(); // Outside the try, so the build does not log it as an error.
  try {
    const auth = await requireApiAdmin({ requireRealAdmin: true, permission: 'viewOrders' });
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || 'ALL';

    const result = await loadInvoices({ page, limit, search, status });
    return NextResponse.json(result);
  } catch (error) {
    console.error('Admin invoices GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch invoices' }, { status: 500 });
  }
}
