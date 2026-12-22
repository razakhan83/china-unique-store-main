'use client';

import { useSession } from 'next-auth/react';

import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';

/** Guests get the order tracking form, signed-in shoppers their list, so each sees their own page's outline. */
export default function OrdersPageSkeleton() {
  const { status } = useSession();
  return status === 'authenticated' ? <OrderListSkeleton /> : <TrackOrderSkeleton />;
}

function TrackOrderSkeleton() {
  return (
    <main className="w-full bg-background px-4 pb-12 pt-4 sm:pb-16 sm:pt-8">
      <div className="mx-auto w-full max-w-xl">
        <div className="mb-5 max-sm:flex max-sm:flex-col max-sm:items-center sm:mb-6">
          <SkeletonLines className="text-2xl md:text-3xl" widths={['7.7em']} />
          <SkeletonLines className="mt-1 w-full text-xs *:justify-center sm:hidden" widths={['20.5rem', '6rem']} />
          <SkeletonLines className="mt-1 hidden text-sm sm:block" widths={['28rem']} />
        </div>

        <div className="space-y-4">
          {['3.75rem', '6.25rem'].map((width) => (
            <div key={width}>
              <SkeletonLines className="mb-1.5 text-sm" widths={[width]} />
              <Skeleton className="h-11 w-full rounded-lg" />
            </div>
          ))}
          <Skeleton className="mt-6 h-11 w-full rounded-lg" />
        </div>

        <div className="mt-6 flex justify-center border-t border-border/80 pt-5">
          <SkeletonLines className="text-xs sm:text-sm" widths={['22.3em']} />
        </div>

        <div className="mt-8 border-t border-border/80 pt-6">
          <div className="mb-3.5 max-sm:flex max-sm:justify-center">
            <SkeletonLines className="text-xs" widths={['14rem']} />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <div key={index} className="rounded-xl border border-border/60 bg-muted/30 p-3.5">
                <SkeletonLines className="text-xs" widths={['6rem']} />
                <SkeletonLines className="mt-1 text-[11px] leading-snug sm:hidden" widths={['14rem']} />
                <SkeletonLines className="mt-1 hidden text-[11px] leading-snug sm:block" widths={['95%', '50%']} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}

function OrderListSkeleton() {
  return (
    <main className="min-h-screen bg-white pb-16 pt-8">
      <div className="container mx-auto max-w-7xl px-4">
        <div className="flex w-full flex-col items-start gap-8 lg:flex-row">
          <div className="flex w-full min-w-0 flex-col lg:flex-1">
            <SkeletonLines className="mb-4 text-2xl md:text-3xl" widths={['5.4em']} />
            <Skeleton className="mb-3 h-10 w-full rounded-xl sm:h-[43.5px] sm:w-[290px]" />
            <SkeletonLines className="mb-5 text-xs sm:text-sm" widths={['11.5em']} />
            <div className="flex flex-col gap-6">
              <OrderCardSkeleton />
              <OrderCardSkeleton />
            </div>
          </div>

          <div className="w-full shrink-0 lg:w-[280px] lg:pt-[72px] xl:w-[320px]">
            <div className="flex flex-col rounded-2xl border border-border bg-muted p-6 shadow-sm">
              <Skeleton className="mb-5 size-12 rounded-xl bg-white" />
              <SkeletonLines className="mb-2 text-[17px]" widths={['13em']} />
              <SkeletonLines className="mb-6 text-[13px] leading-relaxed" widths={['100%', '95%', '100%', '60%']} />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function OrderCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)]">
      <div className="flex flex-col justify-between gap-4 border-b border-border bg-muted px-4 py-4 sm:flex-row sm:items-center sm:gap-0 sm:px-6">
        <div className="flex gap-8 sm:gap-16">
          {['7rem', '4.5rem'].map((width) => (
            <div key={width} className="flex flex-col gap-0.5 sm:gap-1">
              <SkeletonLines className="text-[10px] sm:text-[11px]" widths={[width]} />
              <SkeletonLines className="text-[13px] sm:text-sm" widths={[width]} />
            </div>
          ))}
        </div>
        <div className="mt-1 flex flex-col gap-1.5 border-t border-border pt-3 sm:mt-0 sm:items-end sm:gap-1 sm:border-0 sm:pt-0">
          <SkeletonLines className="text-[13px] sm:text-sm" widths={['10rem']} />
          <SkeletonLines className="text-[13px]" widths={['13rem']} />
        </div>
      </div>

      <div className="p-6">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <SkeletonLines className="text-[15px] leading-snug sm:hidden" widths={['9rem', '7.5rem']} />
            <SkeletonLines className="hidden text-[19px] leading-snug sm:block" widths={['17rem']} />
            <SkeletonLines className="text-xs sm:text-sm" widths={['10rem']} />
          </div>
          <Skeleton className="h-12 w-16 shrink-0 sm:h-16 sm:w-20" />
        </div>
        <div className="mb-10 mt-4 flex h-[26px] w-full max-w-3xl items-center sm:h-[30px]">
          <Skeleton className="h-[3px] w-full rounded-full" />
        </div>
        <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-border pt-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-full" />
            <SkeletonLines className="text-sm" widths={['3.5rem']} />
          </div>
          <div className="mt-6 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Skeleton className="h-11 w-full rounded-xl sm:w-[152px]" />
            <Skeleton className="h-11 w-full rounded-xl sm:w-[240px]" />
          </div>
        </div>
      </div>
    </div>
  );
}
