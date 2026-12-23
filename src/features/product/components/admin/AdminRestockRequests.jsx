import { AdminTableSkeleton } from '@/components/admin/AdminSkeletons';
import AdminRestockRequestsClient from '@/features/product/components/admin/AdminRestockRequestsClient';
import { getAdminStockRequests } from '@/features/product/product-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function AdminRestockRequests({ page, status, productSearch }) {
  await requireAdmin({ permission: 'viewProducts' });

  const requests = await getAdminStockRequests({ page, limit: 20, status, productSearch });

  return (
    <AdminRestockRequestsClient
      initialRequests={requests.items}
      total={requests.total}
      totalPages={requests.totalPages}
      currentPage={requests.page}
      initialStatus={status}
      initialProductSearch={productSearch}
    />
  );
}

export function AdminRestockRequestsSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight text-foreground md:text-xl">Restock Requests</h2>
      </div>
      <AdminTableSkeleton rows={8} />
    </div>
  );
}
