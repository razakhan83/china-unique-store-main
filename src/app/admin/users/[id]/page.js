import { Suspense } from 'react';

import { CustomerDetail, CustomerDetailSkeleton } from '@/features/user/components/admin/CustomerDetail';

export function generateMetadata({ params }) {
  return params.then(({ id }) => ({
    title: `Customer: ${decodeURIComponent(id || '')} | Admin`,
  }));
}

export default function CustomerDetailPage({ params }) {
  return (
    <Suspense fallback={<CustomerDetailSkeleton />}>
      {params.then(({ id }) => (
        <CustomerDetail id={id} />
      ))}
    </Suspense>
  );
}
