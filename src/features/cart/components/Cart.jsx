import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import { CartLineItemSkeleton } from '@/features/cart/components/CartLineItem';
import CartPageClient from '@/features/cart/components/CartPageClient';
import { getStoreSettings } from '@/features/settings/settings-queries';

/** The settings are cached, so this is part of the static page. The cart itself is read in the browser. */
export async function Cart() {
  const settings = await getStoreSettings();

  return (
    <CartPageClient
      whatsappNumber={settings?.whatsappNumber || ''}
      storeName={settings?.storeName || 'China Unique Store'}
      freeShippingThreshold={Number(settings?.freeShippingThreshold) || 0}
      karachiFee={Number(settings?.karachiDeliveryFee) || 200}
      outsideKarachiFee={Number(settings?.outsideKarachiDeliveryFee) || 300}
      skeleton={<CartSkeleton />}
    />
  );
}

export function CartSkeleton() {
  return (
    <div>
      <SkeletonLines className="type-page" widths={['6.75em']} />

      <div className="mt-2 grid gap-8 lg:mt-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-12 xl:gap-16">
        <div>
          <div className="flex min-h-11 items-center justify-between gap-4">
            <SkeletonLines className="w-full text-sm" widths={['3rem']} />
            <SkeletonLines className="shrink-0 text-sm" widths={['4.25rem']} />
          </div>
          <div className="border-y border-border">
            <CartLineItemSkeleton />
          </div>
        </div>

        <div>
          <div className="flex flex-col gap-5 rounded-xl border border-border bg-card p-5">
            <SkeletonLines className="type-title" widths={['7.75em']} />
            <div className="flex flex-col gap-3 text-sm">
              <div className="flex justify-between">
                <SkeletonLines widths={['3.75rem']} />
                <SkeletonLines widths={['4rem']} />
              </div>
              <div className="flex justify-between">
                <SkeletonLines widths={['3.5rem']} />
                <SkeletonLines className="*:justify-end" widths={['6.5rem', '8.5rem']} />
              </div>
            </div>
            <div>
              <SkeletonLines className="text-sm" widths={['16rem']} />
              <Skeleton className="mt-2 h-2 w-full rounded-full" />
            </div>
            <div className="border-t border-border pt-4">
              <div className="flex items-baseline justify-between">
                <SkeletonLines widths={['7rem']} />
                <SkeletonLines className="text-xl" widths={['5rem']} />
              </div>
              <SkeletonLines className="mt-1 text-xs" widths={['19rem']} />
            </div>
            <div className="flex flex-col gap-2">
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-12 w-full rounded-lg" />
            </div>
          </div>
          <div className="mt-5 flex flex-col gap-3 px-5 text-sm">
            {['17rem', '15.5rem', '20rem'].map((width) => (
              <div key={width} className="flex items-start gap-2.5">
                <Skeleton className="mt-0.5 size-4 shrink-0" />
                <SkeletonLines className="min-w-0 flex-1" widths={[width]} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
