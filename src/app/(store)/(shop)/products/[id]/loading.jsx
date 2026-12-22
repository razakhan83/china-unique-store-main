import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';

/** Same columns, spacing and text sizes as the product page. */
export default function ProductDetailLoading() {
  return (
    <div className="product-detail-shell min-h-[100dvh] bg-background">
      <div className="container mx-auto max-w-7xl px-4 pb-0 pt-1 md:pt-7">
        <SkeletonLines className="hidden pb-1 text-sm md:block" widths={['33rem']} />
      </div>

      <div className="container mx-auto max-w-7xl px-4 pb-[calc(env(safe-area-inset-bottom)+var(--mobile-bottom-nav-offset)+3.5rem)] pt-0 md:pb-8 md:pt-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:gap-8 lg:gap-12">
          <div className="flex w-full flex-col gap-3 md:w-[50%] lg:w-[55%]">
            <Skeleton className="aspect-square w-full rounded-xl" />
            <div className="-ml-4 hidden md:flex">
              {[0, 1, 2].map((index) => (
                <div key={index} className="basis-[33.33%] pl-4">
                  <Skeleton className="aspect-square w-full rounded-lg" />
                </div>
              ))}
            </div>
          </div>

          <div className="flex w-full flex-col gap-4 md:w-[50%] md:gap-6 lg:w-[45%]">
            <div className="mt-2 flex items-start justify-between gap-4">
              <SkeletonLines className="w-full text-2xl leading-tight md:hidden" widths={['92%', '55%']} />
              <SkeletonLines className="hidden w-full text-3xl leading-tight md:block" widths={['95%']} />
              <Skeleton className="mt-0.5 size-11 shrink-0 rounded-xl md:hidden" />
            </div>

            <div className="mt-2 border-t border-border">
              <SkeletonLines className="border border-transparent py-3 text-sm" widths={['6.5rem']} />
            </div>

            <div className="pt-2">
              <div className="flex flex-col gap-6 md:gap-8">
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <SkeletonLines className="text-lg sm:text-xl" widths={['4em']} />
                  <SkeletonLines className="text-[15px]" widths={['9.75rem']} />
                  <SkeletonLines className="ml-1 text-[13px]" widths={['6.75rem']} />
                </div>
                <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border">
                  {[0, 1, 2, 3].map((index) => (
                    <div key={index} className="flex items-start gap-2 bg-background px-2.5 py-3">
                      <Skeleton className="mt-px size-[18px] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <SkeletonLines className="text-xs leading-tight" widths={['6rem']} />
                        <SkeletonLines className="mt-0.5 text-[11px] leading-snug" widths={['6.5rem']} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4 pt-2">
                <div className="space-y-1.5">
                  <SkeletonLines className="text-sm" widths={['3.75rem']} />
                  <Skeleton className="h-11 w-32 rounded-lg" />
                </div>
                <div className="flex flex-col gap-3">
                  <Skeleton className="h-12 w-full rounded-xl" />
                  <Skeleton className="h-12 w-full rounded-xl" />
                </div>
              </div>
              </div>
              <div className="mt-5 flex justify-center">
                <SkeletonLines className="text-sm" widths={['13rem']} />
              </div>
            </div>

            <div className="border-y border-border">
              <SkeletonLines className="border border-transparent py-3 text-sm" widths={['7.5rem']} />
            </div>
          </div>
        </div>

        <div className="mx-auto mt-6 w-full max-w-4xl px-4 md:mt-16 md:px-0">
          <div className="border-t border-border/60">
            {['6rem', '5.5rem'].map((width) => (
              <SkeletonLines key={width} className="border-b border-border/60 py-3 text-base md:py-5 md:text-lg" widths={[width]} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
