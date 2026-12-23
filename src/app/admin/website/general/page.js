import { Suspense } from 'react';
import { AdminGeneralSettings, AdminGeneralSettingsSkeleton } from '@/features/settings/components/admin/AdminGeneralSettings';

export default function GeneralSettingsPage() {
  return (
    <Suspense fallback={<AdminGeneralSettingsSkeleton />}>
      <AdminGeneralSettings />
    </Suspense>
  );
}
