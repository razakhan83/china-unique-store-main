import { AdminFieldSkeleton, AdminSectionSkeleton, AdminToggleSkeleton } from '@/components/admin/AdminSkeletons';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import AdminStoreSetupClient from '@/features/settings/components/admin/AdminStoreSetupClient';
import { PageIntroSkeleton } from '@/features/settings/components/admin/settingsShared';
import { getAdminSettings } from '@/features/settings/settings-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function AdminStoreSetup() {
  await requireAdmin({ permission: 'manageSettings' });
  const settings = await getAdminSettings();

  return <AdminStoreSetupClient initialSettings={settings} />;
}

function LogoCardSkeleton() {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-background/75 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <SkeletonLines className="text-sm leading-snug" widths={['8rem']} />
          <SkeletonLines className="text-sm leading-normal" widths={['100%', '70%']} />
        </div>
        <Skeleton className="h-8.5 w-22 shrink-0 rounded-xl" />
      </div>
      <Skeleton className="h-36 w-full rounded-2xl" />
      <Skeleton className="h-11 w-full rounded-lg" />
    </div>
  );
}

function ColorFieldSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      <SkeletonLines className="text-sm leading-snug" widths={['8rem']} />
      <div>
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 shrink-0 rounded-lg" />
          <Skeleton className="h-11 flex-1 rounded-lg" />
        </div>
        <SkeletonLines className="mt-0.5 text-sm leading-normal" widths={['100%', '90%']} />
      </div>
    </div>
  );
}

export function AdminStoreSetupSkeleton() {
  return (
    <div className="w-full">
      <div className="mb-6">
        <PageIntroSkeleton titleWidth="w-40" descriptionWidth="w-[32rem] max-w-full" />
      </div>

      <div className="space-y-6">
        <AdminSectionSkeleton>
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/20 p-4 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0 flex-1">
              <SkeletonLines className="text-sm" widths={['11rem']} />
              <SkeletonLines className="mt-1 text-xs" widths={['20rem']} />
            </div>
            <Skeleton className="h-9 w-full max-md:h-11 md:w-44" />
          </div>
        </AdminSectionSkeleton>

        <AdminSectionSkeleton>
          <AdminFieldSkeleton className="max-w-xl" help={['100%', '35%']} tight />
        </AdminSectionSkeleton>

        <AdminSectionSkeleton>
          <div className="grid gap-6 sm:grid-cols-2 max-w-2xl">
            <ColorFieldSkeleton />
            <ColorFieldSkeleton />
          </div>
        </AdminSectionSkeleton>

        <AdminSectionSkeleton>
          <div className="grid gap-4 lg:grid-cols-2">
            <LogoCardSkeleton />
            <LogoCardSkeleton />
          </div>
        </AdminSectionSkeleton>

        <AdminSectionSkeleton>
          <div className="max-w-xl">
            <LogoCardSkeleton />
            <AdminFieldSkeleton className="mt-4" help={['100%', '10%']} tight />
          </div>
        </AdminSectionSkeleton>

        <AdminSectionSkeleton>
          <AdminToggleSkeleton />
          <div className="space-y-3">
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <SkeletonLines className="text-sm leading-snug" widths={['12rem']} />
                <Skeleton className="h-11 w-full rounded-lg" />
              </div>
              <Skeleton className="h-9 w-20 shrink-0 max-md:h-11" />
            </div>
            <div className="space-y-2">
              <SkeletonLines className="text-sm leading-snug" widths={['6rem']} />
              {Array.from({ length: 2 }).map((_, index) => (
                <div key={index} className="rounded-lg border border-border bg-muted/20 px-4 py-3">
                  <div className="mb-2 flex h-8 items-center justify-between gap-3">
                    <SkeletonLines className="w-24 text-xs" />
                    <Skeleton className="h-5 w-28" />
                  </div>
                  <SkeletonLines className="text-sm" widths={['60%']} />
                </div>
              ))}
            </div>
          </div>
        </AdminSectionSkeleton>

        <div className="pb-4">
          <Skeleton className="h-9 w-40 max-md:h-11" />
        </div>
      </div>
    </div>
  );
}
