import 'server-only';

import { loadInvoiceById } from '@/features/invoice/invoice-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function getInvoiceMetadata(id) {
  await requireAdmin({ permission: 'viewOrders' });
  const invoice = await loadInvoiceById(id);
  if (!invoice) return { title: 'Invoice Not Found' };
  return { title: `Invoice ${invoice.invoiceNumber} | China Unique Admin` };
}
