import { cacheLife, cacheTag } from 'next/cache';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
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

const TITLE = 'text-[1.15rem]';

function CheckboxRow({ width }) {
  return (
    <div className={styles.checkboxRow}>
      <Skeleton className="size-4 shrink-0 rounded" />
      <SkeletonLines className="min-w-0 flex-1 text-[0.835rem] leading-5" widths={[width]} />
    </div>
  );
}

function CartItemSkeleton() {
  return (
    <div className="mb-4 flex items-start gap-3 pb-1">
      <Skeleton className="size-16 shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <SkeletonLines className="w-full text-[13px] leading-snug max-lg:hidden" widths={['85%']} />
          <SkeletonLines className="w-full text-[13px] leading-snug lg:hidden" widths={['90%', '50%']} />
          <SkeletonLines className="shrink-0 text-[13px] leading-5" widths={['3.3rem']} />
        </div>
        <SkeletonLines className="mt-0.5 text-xs" widths={['4.5rem']} />
        <div className="mt-2.5 flex items-center justify-between">
          <Skeleton className="h-8 w-[90px] rounded-lg sm:h-7 sm:w-[82px]" />
          <SkeletonLines className="py-1 text-xs" widths={['4.5rem']} />
        </div>
      </div>
    </div>
  );
}

/** Same boxes as CheckoutClient, down to the two bars that stay on screen. */
export function CheckoutSkeleton() {
  return (
    <div>
      <div className="sticky top-0 z-50 flex w-full items-center border-b border-border/40 bg-background px-4 py-4 shadow-sm lg:px-8">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between">
          <Skeleton className="h-5 w-5 sm:w-[63px]" />
          <Skeleton className="h-6 w-28 sm:h-8" />
          <SkeletonLines className="text-[1.1rem] sm:text-[1.35rem]" widths={['4.55em']} />
        </div>
      </div>

      <div className={styles.mobileOrderSummary}>
        <div className={styles.mobileOrderSummaryTrigger}>
          <SkeletonLines className="text-sm leading-6" widths={['12.4rem']} />
          <SkeletonLines className="text-base" widths={['4rem']} />
        </div>
      </div>

      <div className={styles.checkoutShell}>
        <div className={styles.leftPanel}>
          <div className={styles.leftPanelInner}>
            <div className={styles.sectionBlock}>
              <div className={styles.sectionTitleRow}>
                <SkeletonLines className={`${TITLE} leading-[1.2]`} widths={['4.5rem']} />
                <SkeletonLines className="text-[0.82rem] leading-5" widths={['2.4rem']} />
              </div>
              <div className="flex flex-col gap-3">
                <Skeleton className="h-12 w-full rounded-xl" />
                <CheckboxRow width="17rem" />
              </div>
            </div>

            <div className={styles.sectionBlock}>
              <SkeletonLines className={`${TITLE} mb-[0.65rem] leading-7`} widths={['4.5rem']} />
              <div className="flex flex-col gap-3">
                <div className={styles.inputRow2}>
                  <Skeleton className="h-12 w-full rounded-xl" />
                  <Skeleton className="h-12 w-full rounded-xl" />
                </div>
                <Skeleton className="mb-1.5 h-[76px] w-full rounded-xl" />
                <Skeleton className="h-12 w-full rounded-xl" />
                <CheckboxRow width="13.25rem" />
              </div>
            </div>

            <div className={styles.sectionBlock}>
              <SkeletonLines className={`${TITLE} leading-7`} widths={['4.8rem']} />
              <SkeletonLines className="mb-[0.65rem] mt-1 text-[0.8rem] leading-[1.2rem]" widths={['13rem']} />
              <div className={styles.paymentOptions}>
                {['9.75rem', '5.6rem'].map((width) => (
                  <div key={width} className={`${styles.paymentOption} pointer-events-none`}>
                    <div className={styles.paymentOptionHeader}>
                      <div className={styles.paymentOptionLeft}>
                        <Skeleton className="size-[1.1rem] shrink-0 rounded-full" />
                        <SkeletonLines className="text-sm leading-[21px]" widths={[width]} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className={styles.billingRow}>
                <Skeleton className="size-4 shrink-0 rounded" />
                <SkeletonLines className="min-w-0 flex-1 text-sm" widths={['16rem']} />
              </div>
            </div>

            <div className="mb-3 mt-6 border-t border-border/60 pt-6 md:hidden">
              <SkeletonLines className={`${TITLE} mb-[0.65rem] leading-7`} widths={['8.6rem']} />
              <CartItemSkeleton />
            </div>
            <Skeleton className="hidden h-13 w-full rounded-xl md:block" />
          </div>
        </div>

        <div className={styles.rightPanel}>
          <div className={styles.rightPanelInner}>
            <CartItemSkeleton />
            <div className="mb-8 mt-8 flex gap-2">
              <Skeleton className="h-11 flex-1 rounded-lg" />
              <Skeleton className="h-11 w-[75px] rounded-lg" />
            </div>
            <div className="flex justify-between text-sm leading-[21px]">
              <SkeletonLines widths={['3.5rem']} />
              <SkeletonLines widths={['3.5rem']} />
            </div>
            <div className="mt-[9px] flex items-center justify-between">
              <div>
                <SkeletonLines className="text-sm leading-[21px]" widths={['3.75rem']} />
                <SkeletonLines className="text-[11px] leading-[17px]" widths={['5.8rem']} />
              </div>
              <SkeletonLines className="text-xs leading-[15px]" widths={['3.75rem']} />
            </div>
            <div className="mt-[37px] flex items-center justify-between">
              <div>
                <SkeletonLines className="text-base" widths={['2.3rem']} />
                <SkeletonLines className="text-[11px] leading-[17px]" widths={['11.5rem']} />
              </div>
              <SkeletonLines className="text-xl leading-[30px]" widths={['5rem']} />
            </div>
          </div>
        </div>
      </div>

      <div className={styles.mobileCheckoutBar}>
        <div className={styles.mobileCheckoutInner}>
          <Skeleton className="h-10 w-[68px]" />
          <Skeleton className="h-11 w-[149px] rounded-xl" />
        </div>
      </div>
    </div>
  );
}
