import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import CampaignsClient from '@/features/product/components/admin/CampaignsClient';
import { getDiscountedProducts } from '@/features/product/product-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function Campaigns() {
  await requireAdmin({ permission: 'viewProducts' });
  return <CampaignsClient initialDiscounted={await getDiscountedProducts()} />;
}

export function CampaignsSkeleton() {
  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <SkeletonLines className="mb-1 text-xs" widths={['12rem']} />
          <div className="flex items-center gap-2">
            <Skeleton className="size-6 shrink-0" />
            <SkeletonLines className="min-w-0 flex-1 text-2xl" widths={['26rem']} />
          </div>
          <SkeletonLines className="mt-1 text-sm" widths={['34rem']} />
        </div>
        <Skeleton className="h-9 w-44 shrink-0 rounded-xl" />
      </div>

      <div className="surface-card rounded-2xl border border-border/70 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-border bg-muted/20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <SkeletonLines className="w-36 text-sm" />
            <Skeleton className="h-6.5 w-20" />
          </div>
          <SkeletonLines className="w-24 text-xs sm:w-80" />
        </div>
        <div className="divide-y divide-border">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="p-3.5 sm:p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                <Skeleton className="size-12 sm:size-14 shrink-0 rounded-xl" />
                <div className="min-w-0">
                  <SkeletonLines className="w-40 text-sm sm:w-64" />
                  <SkeletonLines className="mt-0.5 w-36 text-xs" />
                </div>
              </div>
              <Skeleton className="size-8 shrink-0 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
