import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import FeaturedProductsClient from '@/features/product/components/admin/FeaturedProductsClient';
import { getFeaturedProducts } from '@/features/product/product-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function FeaturedProducts() {
  await requireAdmin({ permission: 'viewProducts' });
  return <FeaturedProductsClient initialFeatured={await getFeaturedProducts()} />;
}

export function FeaturedProductsSkeleton() {
  return (
    <div className="w-full space-y-4 max-w-[1400px] mx-auto admin-page-stack">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <SkeletonLines className="mb-1.5 text-xs" widths={['12rem']} />
          <div className="flex items-center gap-3">
            <Skeleton className="size-9 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1">
              <SkeletonLines className="text-xl sm:text-2xl" widths={['24rem']} />
              <SkeletonLines className="mt-0.5 text-xs" widths={['26rem']} />
            </div>
          </div>
        </div>
        <Skeleton className="h-8.5 w-44 shrink-0 rounded-lg" />
      </div>

      <div className="admin-surface rounded-[0.5rem] border border-border overflow-hidden shadow-2xs">
        <div className="px-3.5 py-2.5 border-b border-border bg-muted/30 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <SkeletonLines className="w-24 text-xs sm:text-sm" />
            <Skeleton className="h-5 w-18 rounded" />
          </div>
          <SkeletonLines className="hidden w-72 text-[11px] sm:block" />
        </div>
        <div className="divide-y divide-border">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="px-3 py-2 sm:px-4 sm:py-2.5 flex items-center justify-between gap-3 bg-card">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <Skeleton className="size-6 shrink-0 rounded" />
                <Skeleton className="size-5 shrink-0 rounded" />
                <Skeleton className="size-9 sm:size-10 shrink-0 rounded-md" />
                <div className="min-w-0">
                  <SkeletonLines className="w-28 text-xs sm:w-64 sm:text-sm" />
                  <SkeletonLines className="mt-0.5 w-24 text-[11px]" />
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Skeleton className="size-7 rounded-lg" />
                <Skeleton className="size-7 rounded-lg" />
                <Skeleton className="size-7 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
