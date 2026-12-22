import ProductCardSkeleton from '@/components/ProductCardSkeleton';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';

const PAGE_WIDTH = 'mx-auto w-full max-w-[1600px]';
const PAGE_PADDING = 'px-4 sm:px-6 md:px-8 lg:px-10 xl:px-14';

/**
 * The results line and as many products as fit on a screen: more would only delay the first response
 * to a tap. Also shown while a filter is being applied.
 */
export function ProductsGridSkeleton() {
  return (
    <div className="min-h-screen w-full">
      <div className="mb-3 px-1 sm:mb-4">
        <SkeletonLines className="text-sm" widths={['9.75rem']} />
      </div>
      <div className="grid auto-rows-max grid-cols-2 gap-1.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <ProductCardSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}

function HeaderSkeleton() {
  return (
    <>
      <div className="products-page-bar fixed inset-x-0 top-[56px] z-30 border-b border-border/50 bg-background/95 md:hidden">
        <div className="flex gap-1.5 overflow-hidden px-4 py-3 sm:px-6">
          {[75, 121, 87, 146, 150].map((width) => (
            <Skeleton key={width} className="h-8 shrink-0 rounded-full" style={{ width }} />
          ))}
        </div>
      </div>
      <div className="h-[70px] md:hidden" />

      <div className={`${PAGE_WIDTH} ${PAGE_PADDING} mb-2 pt-3 md:pt-1`}>
        <SkeletonLines className="mb-2 text-sm" widths={['9.25rem']} />
        <SkeletonLines className="text-2xl md:text-3xl" widths={['5.6em']} />
      </div>
    </>
  );
}

function ToolbarSkeleton() {
  return (
    <div className={`${PAGE_WIDTH} ${PAGE_PADDING} pt-2 md:pt-3`}>
      <div className="flex items-center justify-between gap-3 border-b border-border/50 pb-3">
        <div className="py-0.5 md:hidden">
          <Skeleton className="h-9 w-[81px] rounded-lg" />
        </div>
        <div className="hidden items-center gap-1.5 sm:flex">
          {[78, 104, 105, 103, 95, 97].map((width) => (
            <Skeleton key={width} className="h-7.5 rounded-full" style={{ width }} />
          ))}
        </div>
        <div className="ml-auto flex h-9 items-center gap-3">
          <Skeleton className="h-8.5 w-[123px] rounded-lg sm:w-[179px]" />
          <div className="flex gap-0.5 border-l border-border/60 pl-2">
            <Skeleton className="size-9 rounded-lg" />
            <Skeleton className="size-9 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}

function SidebarSkeleton() {
  return (
    <div className="hidden w-[240px] shrink-0 flex-col py-2 pr-4 md:flex lg:w-[260px]">
      <SkeletonLines className="mb-2.5 px-1 text-xs" widths={['5.75rem']} />
      <div className="flex flex-col space-y-0.5">
        {Array.from({ length: 12 }, (_, index) => (
          <SkeletonLines key={index} className="px-3 py-2 text-sm" widths={[`${45 + ((index * 17) % 35)}%`]} />
        ))}
      </div>
    </div>
  );
}

export default function ProductsPageSkeleton() {
  return (
    <div className="products-page-shell">
      <HeaderSkeleton />
      <ToolbarSkeleton />
      <section className={`${PAGE_WIDTH} px-3 py-2 sm:px-6 md:px-8 lg:px-10 xl:px-14`}>
        <div className="flex items-start gap-4 md:gap-6 lg:gap-8">
          <SidebarSkeleton />
          <div className="w-full min-w-0 flex-1">
            <ProductsGridSkeleton />
          </div>
        </div>
      </section>
    </div>
  );
}
