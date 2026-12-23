import { Suspense } from 'react';
import { AdminShipping, AdminShippingSkeleton } from '@/features/settings/components/admin/AdminShipping';

export const metadata = {
  title: 'Shipping Management - Admin',
  description: 'Manage delivery rates and free shipping threshold.',
};

export default function ShippingPage() {
  return (
    <div className="w-full py-2 md:py-6">
      <Suspense fallback={<AdminShippingSkeleton />}>
        <AdminShipping />
      </Suspense>
    </div>
  );
}
