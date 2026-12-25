import { cacheLife, cacheTag } from 'next/cache';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import { CartLineItemSkeleton } from '@/features/cart/components/CartLineItem';
import CheckoutClient from '@/features/checkout/components/CheckoutClient';
import styles from '@/features/checkout/components/CheckoutClient.module.css';
import { settingsTags } from '@/features/settings/settings-cache';
import { getStoreSettings } from '@/features/settings/settings-queries';

export async function Checkout() {
  'use cache';
  cacheLife('foreverish');
  cacheTag(settingsTags.all);

  const settings = await getStoreSettings();

  // The client half also shows the skeleton until the saved cart has been read from this device.
  return <CheckoutClient settings={settings} skeleton={<CheckoutSkeleton />} />;
}

function FieldSkeleton({ width, className = 'h-11' }) {
  return (
    <div className="flex flex-col gap-2">
      <SkeletonLines className="text-sm leading-snug" widths={[width]} />
      <Skeleton className={`w-full rounded-lg ${className}`} />
    </div>
  );
}

function CheckboxRow({ width }) {
  return (
    <div className="flex items-center gap-3">
      <Skeleton className="size-4 shrink-0 rounded-sm" />
      <SkeletonLines className="min-w-0 flex-1 text-sm leading-snug" widths={[width]} />
    </div>
  );
}

function SummarySkeleton() {
  return (
    <div>
      <div className="-mt-4">
        <CartLineItemSkeleton />
      </div>
      <div className="flex gap-2 border-y border-border py-4">
        <Skeleton className="h-11 flex-1 rounded-lg" />
        <Skeleton className="h-11 w-[72px] rounded-lg" />
      </div>
      <div className="flex flex-col gap-3 py-4 text-sm">
        <div className="flex justify-between">
          <SkeletonLines widths={['3.75rem']} />
          <SkeletonLines widths={['4rem']} />
        </div>
        <div className="flex justify-between">
          <div>
            <SkeletonLines widths={['3.5rem']} />
            <SkeletonLines className="text-xs" widths={['6.5rem']} />
          </div>
          <SkeletonLines widths={['4.5rem']} />
        </div>
      </div>
      <div className="border-t border-border pt-4">
        <div className="flex items-baseline justify-between">
          <SkeletonLines className="text-base" widths={['2.5rem']} />
          <SkeletonLines className="text-xl" widths={['5rem']} />
        </div>
        <SkeletonLines className="mt-0.5 text-xs" widths={['14rem']} />
      </div>
    </div>
  );
}

/** Same boxes as CheckoutClient, down to the two bars that stay on screen. */
export function CheckoutSkeleton() {
  return (
    <div>
      <div className="sticky top-0 z-50 border-b border-border bg-background">
        <div className="store-container flex h-16 items-center justify-between">
          <Skeleton className="h-5 w-5 sm:w-16" />
          <Skeleton className="h-8 w-28" />
          <SkeletonLines className="type-title" widths={['4.55em']} />
        </div>
      </div>

      <div className="border-b border-border bg-muted lg:hidden">
        <div className="flex min-h-14 items-center justify-between gap-3 px-4 md:px-6">
          <SkeletonLines className="w-full text-sm" widths={['10.5rem']} />
          <SkeletonLines className="shrink-0 text-base" widths={['4rem']} />
        </div>
      </div>

      <div className={styles.checkoutShell}>
        <div className={styles.leftPanel}>
          <div className={`${styles.leftPanelInner} flex flex-col gap-8`}>
            <div>
              <div className="mb-4 flex items-center justify-between gap-4">
                <SkeletonLines className="type-title" widths={['4.25rem']} />
                <SkeletonLines className="text-sm" widths={['3rem']} />
              </div>
              <FieldSkeleton width="10.5rem" />
              <SkeletonLines className="mt-2 text-sm" widths={['19rem']} />
            </div>

            <div>
              <SkeletonLines className="type-title mb-4" widths={['4.5rem']} />
              <div className="flex flex-col gap-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FieldSkeleton width="4.25rem" />
                  <FieldSkeleton width="6.5rem" />
                </div>
                <FieldSkeleton width="7.5rem" className="h-20" />
                <FieldSkeleton width="1.75rem" />
                <CheckboxRow width="16rem" />
              </div>
            </div>

            <div>
              <SkeletonLines className="type-title mb-4" widths={['4.8rem']} />
              <div className="flex flex-col gap-2">
                <Skeleton className="h-12.5 w-full rounded-lg" />
                <Skeleton className="h-12.5 w-full rounded-lg" />
                <div className="mt-3">
                  <CheckboxRow width="17rem" />
                </div>
              </div>
            </div>

            <div className="border-t border-border pt-8 md:hidden">
              <SkeletonLines className="type-title mb-4" widths={['8rem']} />
              <SummarySkeleton />
            </div>
            <Skeleton className="hidden h-12 w-full rounded-lg lg:block" />
          </div>
        </div>

        <div className={styles.rightPanel}>
          <div className={styles.rightPanelInner}>
            <SkeletonLines className="type-title mb-4" widths={['8rem']} />
            <SummarySkeleton />
          </div>
        </div>
      </div>

      <div className={styles.mobileCheckoutBar}>
        <div className={styles.mobileCheckoutInner}>
          <div>
            <SkeletonLines className="text-xs" widths={['6rem']} />
            <SkeletonLines className="text-lg leading-tight" widths={['4.5rem']} />
          </div>
          <Skeleton className="h-12 w-44 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
