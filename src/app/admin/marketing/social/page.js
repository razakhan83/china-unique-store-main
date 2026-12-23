import { Suspense } from 'react';
import { AdminSocialSettings, AdminSocialSettingsSkeleton } from '@/features/settings/components/admin/AdminSocialSettings';

export default function SocialSettingsPage() {
  return (
    <Suspense fallback={<AdminSocialSettingsSkeleton />}>
      <AdminSocialSettings />
    </Suspense>
  );
}
