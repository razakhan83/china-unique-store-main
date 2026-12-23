import { Suspense } from 'react';
import { AdminPaymentSettings, AdminPaymentSettingsSkeleton } from '@/features/settings/components/admin/AdminPaymentSettings';

export const metadata = {
  title: 'Payment Settings | Admin',
};

export default function PaymentMethodsPage() {
  return (
    <Suspense fallback={<AdminPaymentSettingsSkeleton />}>
      <AdminPaymentSettings />
    </Suspense>
  );
}
