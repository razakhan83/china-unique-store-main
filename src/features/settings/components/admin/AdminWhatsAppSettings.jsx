import { AdminFieldSkeleton } from '@/components/admin/AdminSkeletons';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import AdminWhatsAppSettingsClient from '@/features/settings/components/admin/AdminWhatsAppSettingsClient';
import { PageIntroSkeleton } from '@/features/settings/components/admin/settingsShared';
import { getStoreSettings } from '@/features/settings/settings-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function AdminWhatsAppSettings() {
  await requireAdmin({ permission: 'manageSettings' });
  const settings = await getStoreSettings();

  return <AdminWhatsAppSettingsClient initialSettings={settings} />;
}

export function AdminWhatsAppSettingsSkeleton() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-20">
      <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <PageIntroSkeleton titleWidth="w-96 max-w-full" descriptionWidth="w-[32rem] max-w-full" />
        <Skeleton className="h-9 w-40 shrink-0 rounded-lg" />
      </div>

      <div className="grid gap-6">
        <Card className="surface-card">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Skeleton className="size-5 shrink-0" />
              <SkeletonLines className="w-60 text-base leading-snug" />
            </div>
            <SkeletonLines className="text-sm" widths={['36rem']} />
          </CardHeader>
          <CardContent>
            <AdminFieldSkeleton className="max-w-md" help={['100%', '35%']} />
          </CardContent>
        </Card>

        <Card className="surface-card">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Skeleton className="size-5 shrink-0" />
              <SkeletonLines className="w-60 text-base leading-snug" />
            </div>
            <SkeletonLines className="mt-1 text-sm" widths={['40rem']} />
          </CardHeader>
          <CardContent className="space-y-6">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    <Skeleton className="h-6.5 w-7" />
                    <SkeletonLines className="w-32 text-xs" />
                  </div>
                  <SkeletonLines className="w-28 text-[11px] sm:w-44" />
                </div>
                <Skeleton className="h-28 w-full rounded-lg" />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-emerald-500/30 bg-emerald-500/5 shadow-sm">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Skeleton className="size-5 shrink-0" />
              <SkeletonLines className="w-56 text-base leading-snug" />
            </div>
            <SkeletonLines className="text-sm" widths={['100%', '10%']} />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-5 space-y-1.5">
                <SkeletonLines className="text-sm" widths={['8rem']} />
                <Skeleton className="h-9 w-full rounded-lg max-md:h-11" />
              </div>
              <div className="sm:col-span-4 space-y-1.5">
                <SkeletonLines className="text-sm" widths={['6rem']} />
                <Skeleton className="h-9 w-full rounded-lg" />
              </div>
              <Skeleton className="h-9 w-full rounded-lg sm:col-span-3" />
            </div>
            <div className="p-3.5 rounded-xl border border-emerald-500/20 bg-background/80 space-y-1.5">
              <SkeletonLines className="text-[11px]" widths={['14rem']} />
              <SkeletonLines className="text-xs leading-relaxed" widths={['100%', '25%']} />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
