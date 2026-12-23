import { Suspense } from 'react';
import { AdminStoreSetup, AdminStoreSetupSkeleton } from '@/features/settings/components/admin/AdminStoreSetup';

export default function AdminStoreSetupPage() {
  return (
    <Suspense fallback={<AdminStoreSetupSkeleton />}>
      <AdminStoreSetup />
    </Suspense>
  );
}
