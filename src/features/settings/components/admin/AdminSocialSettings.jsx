import {
  AdminBannerSkeleton,
  AdminFieldSkeleton,
  AdminSectionSkeleton,
  AdminToggleSkeleton,
} from '@/components/admin/AdminSkeletons';
import { Skeleton } from '@/components/ui/skeleton';
import AdminSocialSettingsClient from '@/features/settings/components/admin/AdminSocialSettingsClient';
import { FormFieldSkeleton } from '@/features/settings/components/admin/settingsShared';
import { getAdminSettings } from '@/features/settings/settings-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function AdminSocialSettings() {
  // This page shows the Facebook and TikTok access tokens.
  await requireAdmin({ permission: 'manageSettings' });
  const settings = await getAdminSettings();

  return <AdminSocialSettingsClient initialSettings={settings} />;
}

export function AdminSocialSettingsSkeleton() {
  return (
    <div className="w-full max-w-4xl space-y-6">
      <AdminBannerSkeleton imageClassName="aspect-[748/649]" />

      <AdminSectionSkeleton>
        <div className="grid gap-4 md:grid-cols-2">
          <AdminFieldSkeleton className="md:col-span-2" help={['100%', '15%']} tight />
          <FormFieldSkeleton />
          <FormFieldSkeleton />
        </div>
        <AdminToggleSkeleton />
        <div className="grid gap-4 md:grid-cols-2">
          <FormFieldSkeleton />
          <FormFieldSkeleton />
          <div className="md:col-span-2">
            <FormFieldSkeleton />
          </div>
          <FormFieldSkeleton />
          <FormFieldSkeleton />
        </div>
      </AdminSectionSkeleton>

      <div className="pb-4">
        <Skeleton className="h-9 w-32 max-md:h-11" />
      </div>
    </div>
  );
}
