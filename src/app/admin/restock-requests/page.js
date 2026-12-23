import { Suspense } from 'react';

import { AdminRestockRequests, AdminRestockRequestsSkeleton } from '@/features/product/components/admin/AdminRestockRequests';
import { parseRestockSearchParams } from '@/features/product/product-search-params';

export const metadata = {
  title: 'Restock Requests | Admin Panel',
};

export default function AdminRestockRequestsPage({ searchParams }) {
  return (
    <Suspense fallback={<AdminRestockRequestsSkeleton />}>
      {searchParams.then((params) => (
        <AdminRestockRequests {...parseRestockSearchParams(params)} />
      ))}
    </Suspense>
  );
}
