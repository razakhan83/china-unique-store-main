import { AdminBannerSkeleton, AdminFieldSkeleton, AdminSectionSkeleton } from '@/components/admin/AdminSkeletons';
import { Skeleton } from '@/components/ui/skeleton';
import AdminGeneralSettingsClient from '@/features/settings/components/admin/AdminGeneralSettingsClient';
import { FormFieldSkeleton } from '@/features/settings/components/admin/settingsShared';
import { getAdminSettings } from '@/features/settings/settings-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function AdminGeneralSettings() {
  await requireAdmin({ permission: 'manageSettings' });
  const settings = await getAdminSettings();

  return <AdminGeneralSettingsClient initialSettings={settings} />;
}

export function AdminGeneralSettingsSkeleton() {
  return (
    <div className="w-full max-w-4xl space-y-6">
      <AdminBannerSkeleton imageClassName="aspect-[800/613]" />

      <AdminSectionSkeleton>
        <div className="flex flex-col gap-5">
          <FormFieldSkeleton />
          <FormFieldSkeleton />
          <AdminFieldSkeleton control="h-28" />
          <AdminFieldSkeleton help={['22rem']} tight />
          <AdminFieldSkeleton help={['24rem']} tight />
        </div>
      </AdminSectionSkeleton>

      <div className="pb-4">
        <Skeleton className="h-9 w-32 max-md:h-11" />
      </div>
    </div>
  );
}
