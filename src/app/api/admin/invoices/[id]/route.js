import { NextResponse } from 'next/server';
import { requireApiAdmin } from '@/features/user/user-guards';
import { loadInvoiceById } from '@/features/invoice/invoice-queries';

export async function GET(request, { params }) {
  try {
    const auth = await requireApiAdmin({ requireRealAdmin: true, permission: 'viewOrders' });
    if (auth.error) return auth.error;

    const { id } = await params;
    const invoice = await loadInvoiceById(id);
    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    return NextResponse.json({ invoice });
  } catch (error) {
    console.error('Admin invoices [id] GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch invoice details' }, { status: 500 });
  }
}
