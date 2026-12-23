import { Suspense } from 'react';
import { AdminDarkModeSettings, AdminDarkModeSettingsSkeleton } from '@/features/settings/components/admin/AdminDarkModeSettings';

export default function DarkModeSettingsPage() {
  return (
    <Suspense fallback={<AdminDarkModeSettingsSkeleton />}>
      <AdminDarkModeSettings />
    </Suspense>
  );
}
