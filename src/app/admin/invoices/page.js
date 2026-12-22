import { loadInvoices } from '@/lib/invoiceQueries';
import AdminInvoicesClient from './AdminInvoicesClient';
import { requireAdmin } from '@/lib/requireAdmin';

export const metadata = {
  title: 'Invoices | China Unique Admin',
};

export default async function AdminInvoicesPage() {
  await requireAdmin({ requireRealAdmin: true, permission: 'viewOrders' });
  const initialData = await loadInvoices({ page: 1, limit: 20, search: '', status: 'ALL' });
  return <AdminInvoicesClient initialData={initialData} />;
}
