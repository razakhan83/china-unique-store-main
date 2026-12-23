import { AdminTableSkeleton } from '@/components/admin/AdminSkeletons';
import ManualCustomersClient from '@/features/invoice/components/admin/ManualCustomersClient';
import { loadManualCustomers } from '@/features/invoice/invoice-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function ManualCustomers() {
  await requireAdmin({ requireRealAdmin: true, permission: 'viewCustomers' });
  const initialData = await loadManualCustomers();

  return (
    <div className="flex h-full w-full flex-col">
      <ManualCustomersClient initialData={initialData} />
    </div>
  );
}

export function ManualCustomersSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight text-foreground md:text-xl">Manual Customers</h2>
      </div>
      <AdminTableSkeleton rows={8} />
    </div>
  );
}
