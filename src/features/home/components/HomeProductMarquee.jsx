import dynamic from 'next/dynamic';
import { cacheLife, cacheTag } from 'next/cache';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import { HOME_PAGE_LIFE } from '@/features/home/home-cache';
import { productTags } from '@/features/product/product-cache';

const TiltedProductMarquee = dynamic(() => import('@/features/product/components/TiltedProductMarquee'), {
  loading: () => <HomeProductMarqueeSkeleton />,
});

export default async function HomeProductMarquee() {
  'use cache';
  cacheLife(HOME_PAGE_LIFE);
  cacheTag(productTags.all, productTags.lists);

  return <TiltedProductMarquee />;
}

/** Same frame, card sizes and row count as TiltedProductMarquee, whose third row is hidden on phones. */
export function HomeProductMarqueeSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="w-full overflow-hidden border-t border-border/50 bg-background py-8 md:py-12"
      style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 600px' }}
    >
      <div className="container mx-auto mb-6 max-w-2xl px-4">
        <SkeletonLines className="mb-1.5 text-xl md:text-2xl *:justify-center" widths={['13em']} />
        <SkeletonLines className="text-xs sm:hidden *:justify-center" widths={['95%', '45%']} />
        <SkeletonLines className="hidden text-xs sm:block md:text-sm *:justify-center" widths={['34em']} />
      </div>

      <div className="container mx-auto max-w-7xl px-4">
        <div className="flex w-full flex-col gap-4 overflow-hidden py-2 md:gap-5">
          {[0, 1, 2].map((row) => (
            <div key={row} className={`gap-4 py-1 md:gap-5 ${row === 2 ? 'hidden md:flex' : 'flex'}`}>
              {[0, 1, 2, 3, 4, 5, 6].map((card) => (
                <Skeleton key={card} animate={false} className="aspect-[4/5] w-[120px] shrink-0 rounded-xl sm:w-[150px] md:w-[180px]" />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
