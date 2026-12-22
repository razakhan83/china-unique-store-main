import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';

/** Same cards and columns as the order page. */
export default function OrderDetailSkeleton() {
  return (
    <main className="min-h-screen bg-background pb-20 pt-12">
      <div className="container mx-auto max-w-7xl px-4">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <SkeletonLines className="mb-4 text-sm" widths={['10rem']} />
            <SkeletonLines className="text-2xl md:text-3xl" widths={['5.8em']} />
            <SkeletonLines className="mt-2 sm:hidden" widths={['95%', '45%']} />
            <SkeletonLines className="mt-2 hidden sm:block" widths={['28rem']} />
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Skeleton className="h-11 rounded-lg sm:w-[122px]" />
            <Skeleton className="h-11 rounded-lg sm:w-[88px]" />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3 md:gap-6">
          <div className="flex min-w-0 flex-col gap-4 md:col-span-2 md:gap-6">
            <Card>
              <CardHeader className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="flex min-w-0 flex-col space-y-1.5">
                  <SkeletonLines className="text-lg leading-snug md:text-xl md:leading-snug" widths={['12rem']} />
                  <SkeletonLines className="text-xs sm:text-sm" widths={['18rem']} />
                </div>
                <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:flex-col sm:items-end sm:gap-3">
                  <Skeleton className="h-5 w-28 rounded-full" />
                  <Skeleton className="h-8 w-28 rounded-lg sm:h-9" />
                </div>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <SkeletonLines className="text-base leading-snug" widths={['2.75rem']} />
                <SkeletonLines className="text-sm" widths={['9.5rem']} />
              </CardHeader>
              <CardContent className="px-0 sm:px-6">
                <Skeleton className="mb-2 hidden h-8 w-full sm:block" />
                {[0, 1].map((index) => (
                  <div key={index} className="max-sm:border-b max-sm:px-4 max-sm:py-4 sm:border-b sm:p-2">
                    <div className="flex items-center gap-4">
                      <Skeleton className="size-16 shrink-0 rounded-md sm:size-12" />
                      <SkeletonLines className="min-w-0 flex-1 text-sm" widths={['70%']} />
                      <SkeletonLines className="hidden text-sm sm:block" widths={['4rem']} />
                    </div>
                    <div className="mt-4 flex justify-between border-t pt-2 sm:hidden">
                      <SkeletonLines className="text-sm" widths={['2.5rem']} />
                      <SkeletonLines className="text-sm" widths={['4rem']} />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="flex flex-col gap-4 md:gap-6">
            <Card>
              <CardHeader className="pb-3">
                <SkeletonLines className="text-base leading-snug" widths={['9.5rem']} />
              </CardHeader>
              <CardContent className="space-y-2">
                <SkeletonLines className="text-xs leading-relaxed" widths={['100%', '90%']} />
                <Skeleton className="h-10 w-full rounded-xl" />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <SkeletonLines className="text-base leading-snug" widths={['5rem']} />
              </CardHeader>
              <CardContent className="space-y-4">
                {['4rem', '3.75rem'].map((width) => (
                  <div key={width} className="flex justify-between">
                    <SkeletonLines className="text-sm" widths={[width]} />
                    <SkeletonLines className="text-sm" widths={['4rem']} />
                  </div>
                ))}
                <div className="h-px bg-border" />
                <div className="flex justify-between">
                  <SkeletonLines className="text-lg" widths={['2.5rem']} />
                  <SkeletonLines className="text-lg" widths={['5rem']} />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <SkeletonLines className="text-base leading-snug" widths={['10rem']} />
              </CardHeader>
              <CardContent>
                <SkeletonLines className="text-sm" widths={['7rem']} />
                <SkeletonLines className="mt-1 text-sm leading-relaxed" widths={['100%', '55%']} />
                <SkeletonLines className="mt-1 text-sm" widths={['6.5rem']} />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </main>
  );
}
