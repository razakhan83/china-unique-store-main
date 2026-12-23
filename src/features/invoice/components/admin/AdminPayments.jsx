import { AdminTableSkeleton } from '@/components/admin/AdminSkeletons';
import AdminPaymentsClient from '@/features/invoice/components/admin/AdminPaymentsClient';
import { loadPayments } from '@/features/invoice/invoice-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function AdminPayments() {
  await requireAdmin({ permission: 'viewOrders' });
  const payments = await loadPayments({ limit: 100 });
  return <AdminPaymentsClient initialPayments={payments} />;
}

export function AdminPaymentsSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight text-foreground md:text-xl">Payments</h2>
      </div>
      <AdminTableSkeleton rows={8} />
    </div>
  );
}
