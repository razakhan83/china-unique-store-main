import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import OrderDetailsClient from '@/features/order/components/OrderDetailsClient';
import { toCustomerOrderView } from '@/features/order/order-customer-view';
import { isOrderOwnedByAccount } from '@/features/order/order-ownership';
import { getOrderDocument } from '@/features/order/order-queries';
import { getStoreSettings } from '@/features/settings/settings-queries';
import { authOptions } from '@/features/user/user-auth';
import { getSiteUrl } from '@/lib/siteUrl';

export async function OrderDetails({ id, token }) {
  // 1. Fetch Order
  const [orderDoc, session, settings] = await Promise.all([
    getOrderDocument(id),
    getServerSession(authOptions),
    getStoreSettings(),
  ]);

  if (!orderDoc) {
    redirect('/orders');
  }

  // 2. Security Check (Magic Link vs Session)
  const isAuthorizedViaToken = Boolean(token) && Boolean(orderDoc.secureToken) && orderDoc.secureToken === token;
  const isAuthorizedViaSession = isOrderOwnedByAccount(orderDoc, session?.user?.email);

  if (!isAuthorizedViaToken && !isAuthorizedViaSession) {
    // If neither authorized, force login
    redirect('/api/auth/signin?callbackUrl=/orders/' + id);
  }

  // Only customer-safe fields leave the server (no vendor sourcing, cost or internal data).
  const order = toCustomerOrderView(orderDoc);

  const siteUrl = getSiteUrl();
  const invoiceBranding = {
    storeName: settings.storeName,
    supportEmail: settings.supportEmail,
    businessAddress: settings.businessAddress,
    lightLogoUrl: settings.lightLogoUrl,
    darkLogoUrl: settings.darkLogoUrl,
    invoiceLogoScalePercent: settings.invoiceLogoScalePercent,
    baseUrl: siteUrl,
    returnPolicyUrl: `${siteUrl}/refund-policy`,
  };

  return (
    <main className="min-h-screen bg-background pt-4 pb-16 md:pt-8 md:pb-24">
      <div className="store-container">
        <Button render={<Link href="/orders" />} nativeButton={false} variant="ghost" className="-ml-3 text-muted-foreground">
          <ChevronLeft data-icon="inline-start" />
          Back to my orders
        </Button>
        <h1 className="type-page mt-2">Order status</h1>

        <div className="mt-6 md:mt-8">
          <OrderDetailsClient order={order} invoiceBranding={invoiceBranding} />
        </div>

        {!session ? (
          <p className="mt-8 rounded-lg bg-muted px-4 py-3 text-sm">
            You are viewing this order as a guest.{' '}
            <Link href="/api/auth/signin" className="font-semibold text-primary underline underline-offset-4">Sign in</Link>
            {' '}to save it to your account.
          </p>
        ) : null}
      </div>
    </main>
  );
}

/** Same rows and columns as the order page. */
export function OrderDetailsSkeleton() {
  return (
    <main className="min-h-screen bg-background pt-4 pb-16 md:pt-8 md:pb-24">
      <div className="store-container">
        <div className="flex h-11 items-center">
          <SkeletonLines className="text-sm" widths={['9.5rem']} />
        </div>
        <SkeletonLines className="type-page mt-2" widths={['5.8em']} />

        <div className="mt-6 grid gap-8 md:mt-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-12 xl:gap-16">
          <div className="min-w-0">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <SkeletonLines className="type-title" widths={['15rem']} />
                <SkeletonLines className="mt-1 text-sm" widths={['18rem']} />
              </div>
              <Skeleton className="h-11 w-[148px] shrink-0 rounded-lg" />
            </div>

            <SkeletonLines className="type-title mt-8" widths={['4rem']} />
            <div className="mt-3 divide-y divide-border border-y border-border">
              {[0, 1].map((index) => (
                <div key={index} className="flex items-start gap-3 py-4 sm:gap-4">
                  <Skeleton className="size-18 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <SkeletonLines className="text-sm leading-snug" widths={['70%']} />
                    <SkeletonLines className="mt-1 text-sm" widths={['5.5rem']} />
                  </div>
                  <SkeletonLines className="shrink-0 text-sm leading-snug" widths={['4rem']} />
                </div>
              ))}
            </div>
          </div>

          <div className="divide-y divide-border rounded-xl border border-border bg-card px-5 text-sm">
            <div className="py-5">
              <SkeletonLines className="type-title" widths={['9.5rem']} />
              <SkeletonLines className="mt-2 leading-relaxed" widths={['100%', '80%']} />
            </div>
            <div className="py-5">
              <SkeletonLines className="type-title" widths={['5rem']} />
              <div className="mt-3 flex flex-col gap-2">
                {['4rem', '3.75rem'].map((width) => (
                  <div key={width} className="flex justify-between">
                    <SkeletonLines widths={[width]} />
                    <SkeletonLines widths={['4rem']} />
                  </div>
                ))}
                <div className="mt-1 flex items-baseline justify-between border-t border-border pt-3">
                  <SkeletonLines className="text-base" widths={['2.5rem']} />
                  <SkeletonLines className="text-lg" widths={['5rem']} />
                </div>
              </div>
            </div>
            <div className="py-5">
              <SkeletonLines className="type-title" widths={['8rem']} />
              <SkeletonLines className="mt-2" widths={['7rem']} />
              <SkeletonLines className="mt-0.5 leading-relaxed" widths={['100%', '55%']} />
              <SkeletonLines className="mt-0.5" widths={['6.5rem']} />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
