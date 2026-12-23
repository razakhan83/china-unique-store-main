import { Suspense } from 'react';

import { AdminPayments, AdminPaymentsSkeleton } from '@/features/invoice/components/admin/AdminPayments';

export const metadata = {
  title: 'Payments Received | China Unique Admin',
};

export default function PaymentsPage() {
  return (
    <Suspense fallback={<AdminPaymentsSkeleton />}>
      <AdminPayments />
    </Suspense>
  );
}
