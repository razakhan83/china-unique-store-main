import { Suspense } from 'react';
import { AdminSettings, AdminSettingsSkeleton } from '@/features/settings/components/admin/AdminSettings';

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<AdminSettingsSkeleton />}>
      <AdminSettings />
    </Suspense>
  );
}
