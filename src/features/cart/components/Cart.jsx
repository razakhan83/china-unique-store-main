import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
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
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <SkeletonLines className="text-2xl md:text-3xl" widths={['6.75em']} />
          <SkeletonLines className="mt-1 text-sm" widths={['8.75em']} />
        </div>
        <Skeleton className="h-8 w-[110px] rounded-xl" />
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <div className="space-y-4 lg:col-span-8">
          <Card className="rounded-2xl border border-border/70 shadow-xs">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-start gap-4 sm:gap-5">
                <Skeleton className="size-20 shrink-0 rounded-xl sm:size-24" />
                <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 self-stretch">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <SkeletonLines className="text-sm sm:hidden" widths={['95%', '60%']} />
                      <SkeletonLines className="hidden text-base sm:block" widths={['17rem']} />
                      <SkeletonLines className="mt-1 text-sm" widths={['3.25em']} />
                    </div>
                    <Skeleton className="size-8 shrink-0 rounded-lg" />
                  </div>
                  <div className="flex items-center justify-between border-t border-border/50 pt-2.5">
                    <Skeleton className="h-9 w-[98px] rounded-lg" />
                    <SkeletonLines className="text-sm sm:text-base" widths={['4.25em']} />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-4">
          <Card className="rounded-2xl border border-border/80 shadow-sm">
            <CardHeader className="border-b border-border/60 px-5 pb-4 pt-5">
              <SkeletonLines className="text-lg" widths={['7.75em']} />
            </CardHeader>
            <CardContent className="space-y-4 p-5">
              <div className="space-y-2.5">
                <div className="flex justify-between">
                  <SkeletonLines className="text-sm" widths={['8.25em']} />
                  <SkeletonLines className="text-sm" widths={['4em']} />
                </div>
                <div className="flex justify-between">
                  <div>
                    <SkeletonLines className="text-sm leading-[18px]" widths={['3.75em']} />
                    <SkeletonLines className="text-[11px] leading-[18px]" widths={['8.5em']} />
                  </div>
                  <SkeletonLines className="text-xs" widths={['17em']} />
                </div>
              </div>
              <div>
                <SkeletonLines className="text-[13px] leading-[19px]" widths={['16.75em']} />
                <Skeleton className="mt-[7px] h-1 w-full rounded-full" />
              </div>
              <div className="border-t border-border pt-3.5">
                <div className="flex items-center justify-between">
                  <SkeletonLines className="text-base" widths={['7.5em']} />
                  <SkeletonLines className="text-xl" widths={['4em']} />
                </div>
                <SkeletonLines className="mt-1 text-[11px]" widths={['27em']} />
              </div>
              <div className="space-y-2.5 pt-2">
                <Skeleton className="h-12 w-full rounded-xl" />
                <Skeleton className="h-12 w-full rounded-xl" />
              </div>
            </CardContent>
          </Card>
          <div className="space-y-3 rounded-2xl border border-border/60 bg-muted/30 p-4">
            {['15rem', '13.5rem', '18rem'].map((width) => (
              <div key={width} className="flex items-center gap-2.5">
                <Skeleton className="size-4 shrink-0" />
                <SkeletonLines className="min-w-0 flex-1 text-xs" widths={[width]} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
