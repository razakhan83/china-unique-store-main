import { notFound } from 'next/navigation';

import InvoiceFormClient from '@/features/invoice/components/admin/InvoiceFormClient';
import { loadInvoiceById } from '@/features/invoice/invoice-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function EditInvoice({ id }) {
  await requireAdmin({ permission: 'viewOrders' });
  const invoice = await loadInvoiceById(id);
  if (!invoice) notFound();

  return <InvoiceFormClient initialInvoice={invoice} isEdit={true} />;
}
