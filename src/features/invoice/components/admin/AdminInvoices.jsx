import { AdminTableSkeleton } from '@/components/admin/AdminSkeletons';
import AdminInvoicesClient from '@/features/invoice/components/admin/AdminInvoicesClient';
import { loadInvoices } from '@/features/invoice/invoice-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function AdminInvoices() {
  await requireAdmin({ requireRealAdmin: true, permission: 'viewOrders' });
  const initialData = await loadInvoices({ page: 1, limit: 20, search: '', status: 'ALL' });
  return <AdminInvoicesClient initialData={initialData} />;
}

export function AdminInvoicesSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight text-foreground md:text-xl">Invoices</h2>
      </div>
      <AdminTableSkeleton rows={8} />
    </div>
  );
}
