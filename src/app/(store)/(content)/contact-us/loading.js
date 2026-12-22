import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';

export default function Loading() {
  return (
    <div className="bg-background pb-24 pt-6 sm:pt-10">
      <div className="container mx-auto max-w-5xl px-4 sm:px-6">
        <SkeletonLines className="mb-6 text-xs" widths={['7.75rem']} />

        <div className="border-b border-border pb-6">
          <SkeletonLines className="text-2xl md:text-3xl" widths={['9rem']} />
          <SkeletonLines className="mt-2 max-w-xl text-sm leading-relaxed md:hidden" widths={['98%', '90%']} />
          <SkeletonLines className="mt-2 hidden max-w-xl text-sm leading-relaxed md:block" widths={['96%', '18%']} />
        </div>

        <div className="grid gap-10 pt-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-16">
          <div>
            <Skeleton className="h-12 w-full rounded-lg sm:w-[249px]" />
            <div className="mt-6 border-t border-border">
              {['5.5rem', '10.75rem', '8.25rem', '8rem'].map((width) => (
                <div key={width} className="border-b border-border">
                  <div className="flex min-h-14 items-center gap-4 py-3">
                    <Skeleton className="size-[18px] shrink-0" />
                    <SkeletonLines className="w-20 shrink-0 text-sm sm:w-28" widths={['3.5rem']} />
                    <SkeletonLines className="min-w-0 flex-1 text-sm" widths={[width]} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-8">
            <div>
              <SkeletonLines className="text-sm" widths={['5.75rem']} />
              <SkeletonLines className="mt-2 text-sm leading-relaxed" widths={['19.5rem']} />
              <SkeletonLines className="mt-2 text-sm" widths={['17.25rem']} />
              <div className="mt-3 flex min-h-8 items-center">
                <SkeletonLines className="text-sm" widths={['10rem']} />
              </div>
            </div>
            <div>
              <SkeletonLines className="text-sm" widths={['8.75rem']} />
              <div className="mt-2 divide-y divide-border border-y border-border">
                {['6rem', '8.5rem', '11rem', '8rem'].map((width) => (
                  <div key={width}>
                    <div className="flex min-h-11 items-center">
                      <SkeletonLines className="w-full text-sm" widths={[width]} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
