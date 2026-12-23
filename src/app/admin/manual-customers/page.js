import { Suspense } from 'react';

import { ManualCustomers, ManualCustomersSkeleton } from '@/features/invoice/components/admin/ManualCustomers';

export const metadata = {
  title: 'Manual Customers - Admin',
};

export default function ManualCustomersPage() {
  return (
    <Suspense fallback={<ManualCustomersSkeleton />}>
      <ManualCustomers />
    </Suspense>
  );
}
