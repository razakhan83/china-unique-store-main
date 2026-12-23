import { Suspense } from 'react';

import { AdminAccess, AdminAccessSkeleton } from '@/features/user/components/admin/AdminAccess';

export default function AccessSettingsPage() {
  return (
    <Suspense fallback={<AdminAccessSkeleton />}>
      <AdminAccess />
    </Suspense>
  );
}
