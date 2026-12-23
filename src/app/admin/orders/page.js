import { Suspense } from 'react';
import { AdminOrders, AdminOrdersSkeleton } from '@/features/order/components/admin/AdminOrders';
import { parseAdminOrdersSearchParams } from '@/features/order/order-search-params';

export default function AdminOrdersPage({ searchParams }) {
  return (
    <Suspense fallback={<AdminOrdersSkeleton />}>
      {searchParams.then((values) => (
        <AdminOrders {...parseAdminOrdersSearchParams(values)} />
      ))}
    </Suspense>
  );
}
