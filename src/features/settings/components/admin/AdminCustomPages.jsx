import {
  AdminBannerSkeleton,
  AdminFieldSkeleton,
  AdminSectionSkeleton,
  AdminToggleSkeleton,
} from '@/components/admin/AdminSkeletons';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import AdminCustomPagesClient from '@/features/settings/components/admin/AdminCustomPagesClient';
import { FormFieldSkeleton } from '@/features/settings/components/admin/settingsShared';
import { getAdminSettings } from '@/features/settings/settings-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function AdminCustomPages() {
  await requireAdmin({ permission: 'manageSettings' });
  const settings = await getAdminSettings();

  return <AdminCustomPagesClient initialPages={settings.customPages} />;
}

export function AdminCustomPagesSkeleton() {
  return (
    <div className="w-full pb-10 md:pb-0 space-y-6">
      <AdminBannerSkeleton imageClassName="aspect-[842/569]" />

      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        <Skeleton className="h-6.5 w-16 rounded-full" />
        <Skeleton className="h-6.5 w-20 rounded-full" />
        <Skeleton className="h-9 w-full max-md:h-11 sm:w-40" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
        <div className="surface-card rounded-2xl p-4 md:p-5">
          <SkeletonLines className="text-sm" widths={['5rem']} />
          <SkeletonLines className="mb-4 mt-1 text-xs" widths={['100%', '30%']} />
          <div className="flex flex-col gap-2">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="flex flex-col gap-2 rounded-xl border border-border/60 bg-background px-3 py-3">
                <div className="flex items-center justify-between gap-3">
                  <SkeletonLines className="w-32 text-sm" />
                  <Skeleton className="h-5 w-12 rounded-full" />
                </div>
                <SkeletonLines className="text-xs" widths={['6rem']} />
                <div className="flex gap-1.5">
                  <Skeleton className="h-6.5 w-16 rounded-full" />
                  <Skeleton className="h-6.5 w-16 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <AdminSectionSkeleton>
            <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/20 px-4 py-4 md:flex-row md:items-center md:justify-between">
              <div>
                <SkeletonLines className="w-24 text-xs" />
                <SkeletonLines className="mt-1 w-32 text-sm" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Skeleton className="h-9 w-16 max-md:h-11" />
                <Skeleton className="h-9 w-20 max-md:h-11" />
                <Skeleton className="h-9 w-24 max-md:h-11" />
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <AdminFieldSkeleton help={['18rem']} tight />
              <FormFieldSkeleton />
              <AdminFieldSkeleton help={['16rem']} tight />
              <FormFieldSkeleton />
            </div>

            <div className="flex flex-col gap-2">
              <div className="mb-2 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <SkeletonLines className="text-sm leading-snug" widths={['6rem']} />
                  <SkeletonLines className="text-xs leading-normal" widths={['20rem']} />
                </div>
                <Skeleton className="h-10 w-full max-w-80 shrink-0 rounded-xl" />
              </div>
              <Skeleton className="mb-2.5 h-19 w-full rounded-xl" />
              <div>
                <Skeleton className="h-[345px] w-full rounded-lg max-md:h-[390px]" />
                <SkeletonLines className="mt-0.5 text-sm leading-normal" widths={['100%', '40%']} />
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <FormFieldSkeleton />
              <AdminFieldSkeleton control="h-[122px]" />
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <AdminToggleSkeleton />
              <AdminToggleSkeleton />
            </div>
          </AdminSectionSkeleton>

          <div className="pb-4">
            <Skeleton className="h-9 w-44 max-md:h-11" />
          </div>
        </div>
      </div>
    </div>
  );
}
