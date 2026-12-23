import { Suspense } from 'react';

import { AdminProducts, AdminProductsSkeleton } from '@/features/product/components/admin/AdminProducts';
import { parseAdminProductsSearchParams } from '@/features/product/product-search-params';

export default function AdminProductsPage({ searchParams }) {
  return (
    <Suspense fallback={<AdminProductsSkeleton />}>
      {searchParams.then((params) => (
        <AdminProducts {...parseAdminProductsSearchParams(params)} />
      ))}
    </Suspense>
  );
}
