import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import LimitedOffersClient from '@/features/product/components/admin/LimitedOffersClient';
import { getLimitedOffers } from '@/features/product/product-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function LimitedOffers() {
  await requireAdmin({ permission: 'viewProducts' });

  const { selected } = await getLimitedOffers();
  return <LimitedOffersClient initialSelected={selected} />;
}

export function LimitedOffersSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4">
      <div>
        <SkeletonLines className="text-2xl" widths={['16rem']} />
        <SkeletonLines className="mt-1 text-sm" widths={['36rem']} />
        <SkeletonLines className="mt-1 text-sm" widths={['3rem']} />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-11 flex-1 rounded-lg" />
        <Skeleton className="h-9 w-20 rounded-lg" />
      </div>
      <div className="divide-y rounded-xl border">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="flex items-center gap-3 px-3 py-3">
            <SkeletonLines className="w-6 text-sm" widths={['60%']} />
            <div className="min-w-0 flex-1">
              <SkeletonLines className="text-sm" widths={['70%']} />
              <SkeletonLines className="text-xs" widths={['45%']} />
            </div>
            <Skeleton className="size-9 rounded-lg" />
            <Skeleton className="size-9 rounded-lg" />
            <Skeleton className="size-9 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}
