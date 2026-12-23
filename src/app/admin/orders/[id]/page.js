import { Suspense } from 'react';
import { AdminOrderDetail, AdminOrderDetailSkeleton } from '@/features/order/components/admin/AdminOrderDetail';

export const metadata = {
  title: 'Order Details - Admin | China Unique',
};

export default function AdminOrderDetailPage({ params }) {
  return (
    <Suspense fallback={<AdminOrderDetailSkeleton />}>
      {params.then(({ id }) => <AdminOrderDetail id={id} />)}
    </Suspense>
  );
}
