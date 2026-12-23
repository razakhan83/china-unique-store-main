import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import AdminNotificationTemplatesClient from '@/features/settings/components/admin/AdminNotificationTemplatesClient';
import { PageIntroSkeleton } from '@/features/settings/components/admin/settingsShared';
import { getStoreSettings } from '@/features/settings/settings-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function AdminNotificationTemplates() {
  await requireAdmin({ permission: 'manageSettings' });
  const settings = await getStoreSettings();

  return <AdminNotificationTemplatesClient initialSettings={settings} />;
}

const PREVIEW_LINES = ['45%', '0%', '100%', '80%', '0%', '30%', '40%', '45%', '55%', '0%', '100%', '60%', '0%', '100%', '75%', '0%', '30%', '45%'];

export function AdminNotificationTemplatesSkeleton() {
  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageIntroSkeleton titleWidth="w-72 max-w-full" descriptionWidth="w-[34rem] max-w-full" />
        <div className="flex shrink-0 items-center gap-2.5">
          <Skeleton className="h-9 w-28 rounded-xl" />
          <Skeleton className="h-9 w-36 rounded-xl" />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex flex-col gap-1 p-3.5 rounded-2xl border border-border bg-card">
            <div className="flex items-center justify-between">
              <Skeleton className="size-8 rounded-xl" />
              <Skeleton className="h-5 w-14 rounded-md" />
            </div>
            <SkeletonLines className="mt-1 text-sm" widths={['4.5rem']} />
            <SkeletonLines className="text-[11px]" widths={['9rem']} />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <Card className="rounded-2xl border-border bg-card shadow-xs">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <SkeletonLines className="text-lg" widths={['14rem']} />
                  <SkeletonLines className="mt-0.5 text-xs" widths={['20rem']} />
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <SkeletonLines className="w-12 text-xs" />
                  <Skeleton className="h-6 w-11 rounded-full" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <SkeletonLines className="mb-2 text-xs" widths={['16rem']} />
                <div className="flex flex-wrap gap-1.5">
                  {Array.from({ length: 11 }).map((_, index) => (
                    <Skeleton key={index} animate={false} className="h-6.5 w-28 rounded-lg" />
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <SkeletonLines className="text-xs" widths={['8rem']} />
                <Skeleton className="h-11 w-full rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <SkeletonLines className="text-xs" widths={['11rem']} />
                <Skeleton className="h-58 w-full rounded-xl max-md:h-65" />
              </div>
              <div className="space-y-1.5 pt-2 border-t border-border/60">
                <SkeletonLines className="text-xs" widths={['9rem']} />
                <Skeleton className="h-28 w-full rounded-xl" />
                <SkeletonLines className="text-[11px]" widths={['100%', '50%']} />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <Card className="rounded-2xl border-border bg-card shadow-xs">
            <CardHeader className="pb-3 border-b border-border/60">
              <div className="flex items-center justify-between">
                <SkeletonLines className="w-40 text-sm" />
                <Skeleton className="h-7.5 w-32 rounded-lg" />
              </div>
            </CardHeader>
            <CardContent className="p-4 sm:p-5">
              <div className="rounded-xl border border-border/80 bg-background overflow-hidden text-xs shadow-xs">
                <div className="border-b border-border/60 bg-muted/40 p-3 space-y-1.5">
                  <SkeletonLines className="text-[11px]" widths={['10rem']} />
                  <SkeletonLines className="text-[11px]" widths={['14rem']} />
                  <SkeletonLines className="pt-0.5" widths={['80%']} />
                </div>
                <div className="p-4 bg-card space-y-3.5">
                  <div className="flex items-center justify-between pb-3 border-b border-border/50">
                    <SkeletonLines className="w-32 text-sm" />
                    <Skeleton className="h-6 w-20" />
                  </div>
                  <SkeletonLines className="leading-relaxed" widths={PREVIEW_LINES} />
                  <SkeletonLines className="pt-3 border-t border-border/50 text-[10px]" widths={['100%']} />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
