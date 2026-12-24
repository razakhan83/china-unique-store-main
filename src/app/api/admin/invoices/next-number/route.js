import { connection, NextResponse } from 'next/server';
import { previewNextInvoiceNumber } from '@/features/invoice/invoice-number';
import { requireApiAdmin } from '@/features/user/user-guards';

/** Shown in the new invoice form. The real number is taken when the invoice is saved. */
export async function GET() {
  await connection(); // Outside the try, so the build does not log it as an error.
  try {
    const { error } = await requireApiAdmin({ permission: 'editOrders' });
    if (error) return error;

    return NextResponse.json({ nextNumber: await previewNextInvoiceNumber() });
  } catch (error) {
    console.error('Failed to preview the next invoice number:', error);
    return NextResponse.json({ error: 'Failed to fetch next invoice number' }, { status: 500 });
  }
}
