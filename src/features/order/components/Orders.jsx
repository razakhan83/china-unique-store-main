import { connection } from 'next/server';
import { getServerSession } from 'next-auth';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import GuestOrderLookupForm from '@/features/order/components/GuestOrderLookupForm';
import LinkOrdersForm from '@/features/order/components/LinkOrdersForm';
import OrdersClient from '@/features/order/components/OrdersClient';
import SessionSwitch from '@/features/order/components/SessionSwitch';
import { getUserOrders } from '@/features/order/order-queries';
import { getStoreSettings } from '@/features/settings/settings-queries';
import { authOptions } from '@/features/user/user-auth';
import { getSiteUrl } from '@/lib/siteUrl';

const ACCOUNT_BENEFITS = [
  { title: '1-click tracking', text: 'Instant order status without typing details.' },
  { title: 'PDF invoices', text: 'Download digital receipts whenever needed.' },
  { title: 'Faster checkout', text: 'Save addresses for rapid ordering.' },
];

export async function Orders() {
  // Reading the session creates random values, which must happen per request.
  await connection();
  const [session, settings] = await Promise.all([
    getServerSession(authOptions),
    getStoreSettings(),
  ]);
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

  if (!session) {
    return (
      <main className="bg-background pt-6 pb-16 md:pt-10 md:pb-24">
        <div className="store-container grid gap-10 lg:grid-cols-[minmax(0,32rem)_minmax(0,22rem)] lg:gap-20">
          <div>
            <h1 className="type-page">Track your order</h1>
            <p className="mt-2 text-base text-muted-foreground">
              Enter your details below to check live shipping and tracking updates.
            </p>
            <div className="mt-6">
              <GuestOrderLookupForm />
            </div>
          </div>

          <section aria-labelledby="account-benefits" className="max-lg:border-t max-lg:border-border max-lg:pt-8 lg:pt-2">
            <h2 id="account-benefits" className="type-title">Benefits of having an account</h2>
            <dl className="mt-3 divide-y divide-border border-y border-border text-sm">
              {ACCOUNT_BENEFITS.map(({ title, text }) => (
                <div key={title} className="py-3">
                  <dt className="font-semibold">{title}</dt>
                  <dd className="mt-0.5 text-muted-foreground">{text}</dd>
                </div>
              ))}
            </dl>
            <Button render={<Link href="/auth/signin" />} nativeButton={false} variant="outline" className="mt-5">
              Sign in to view all your orders
            </Button>
          </section>
        </div>
      </main>
    );
  }

  const orders = await getUserOrders(session.user.email);

  return (
    <main className="min-h-screen bg-background pt-6 pb-16 md:pt-10 md:pb-24">
      <div className="store-container">
        {orders.length === 0 ? (
          <>
            <h1 className="type-page">My orders</h1>
            <Empty className="border-0 py-16">
              <EmptyHeader>
                <EmptyTitle><span className="type-section">No orders yet</span></EmptyTitle>
                <EmptyDescription>You haven&apos;t placed any orders with this account yet.</EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button render={<Link href="/products" />} nativeButton={false}>
                  Start shopping
                </Button>
              </EmptyContent>
            </Empty>
            <div className="border-t border-border pt-8">
              <LinkOrdersForm />
            </div>
          </>
        ) : (
          <OrdersClient initialOrders={orders} invoiceBranding={invoiceBranding} />
        )}
      </div>
    </main>
  );
}

/** Guests get the order tracking form, signed-in shoppers their list, so each sees their own page's outline. */
export function OrdersSkeleton() {
  return <SessionSwitch signedIn={<OrderListSkeleton />} guest={<TrackOrderSkeleton />} />;
}

function TrackOrderSkeleton() {
  return (
    <main className="bg-background pt-6 pb-16 md:pt-10 md:pb-24">
      <div className="store-container grid gap-10 lg:grid-cols-[minmax(0,32rem)_minmax(0,22rem)] lg:gap-20">
        <div>
          <SkeletonLines className="type-page" widths={['7.7em']} />
          <SkeletonLines className="mt-2 text-base sm:hidden" widths={['95%', '45%']} />
          <SkeletonLines className="mt-2 hidden text-base sm:block" widths={['30rem']} />

          <div className="mt-6 flex flex-col gap-5">
            {['3.75rem', '6.25rem'].map((width) => (
              <div key={width} className="flex flex-col gap-2">
                <SkeletonLines className="text-sm leading-snug" widths={[width]} />
                <Skeleton className="h-11 w-full rounded-lg" />
              </div>
            ))}
            <Skeleton className="h-12 w-full rounded-lg" />
          </div>
        </div>

        <div className="max-lg:border-t max-lg:border-border max-lg:pt-8 lg:pt-2">
          <SkeletonLines className="type-title" widths={['15rem']} />
          <div className="mt-3 divide-y divide-border border-y border-border text-sm">
            {['17rem', '16.5rem', '14rem'].map((width) => (
              <div key={width} className="py-3">
                <SkeletonLines widths={['6.5rem']} />
                <SkeletonLines className="mt-0.5" widths={[width]} />
              </div>
            ))}
          </div>
          <Skeleton className="mt-5 h-11 w-60 rounded-lg" />
        </div>
      </div>
    </main>
  );
}

function OrderListSkeleton() {
  return (
    <main className="min-h-screen bg-background pt-6 pb-16 md:pt-10 md:pb-24">
      <div className="store-container">
        <SkeletonLines className="type-page" widths={['4.6em']} />

        <div className="mt-5 grid gap-10 md:mt-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start lg:gap-12 xl:gap-16">
          <div className="min-w-0">
            <Skeleton className="h-11 w-full rounded-lg sm:w-56" />
            <div className="mt-3 flex min-h-11 items-center">
              <SkeletonLines className="w-full text-sm" widths={['6.5rem']} />
            </div>
            <div className="mt-3 flex flex-col gap-4">
              <OrderCardSkeleton />
              <OrderCardSkeleton />
            </div>
          </div>

          <div className="border-t border-border pt-6 lg:border-t-0 lg:pt-0">
            <SkeletonLines className="type-title" widths={['13rem']} />
            <SkeletonLines className="mt-2 text-sm leading-relaxed" widths={['100%', '95%', '100%', '40%']} />
            <Skeleton className="mt-4 h-11 w-36 rounded-lg" />
          </div>
        </div>
      </div>
    </main>
  );
}

function OrderCardSkeleton() {
  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <SkeletonLines className="type-title min-w-0 flex-1" widths={['17rem']} />
        <Skeleton className="h-6.5 w-24 shrink-0" />
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-4 text-sm">
        <div className="flex h-9 items-center">
          <SkeletonLines widths={['11rem']} />
        </div>
        {['7rem', '3rem', '4rem'].map((width) => (
          <SkeletonLines key={width} widths={[width]} />
        ))}
      </div>
      <div className="mt-4 grid grid-cols-4 gap-1.5 sm:gap-2">
        {['5.5rem', '3.75rem', '3rem', '3.25rem'].map((width) => (
          <div key={width} className="flex min-w-0 flex-col gap-2">
            <Skeleton className="h-1.5 rounded-full" />
            <SkeletonLines className="text-xs leading-tight" widths={[width]} />
          </div>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <Skeleton className="h-11 w-32 rounded-lg" />
        <Skeleton className="h-11 w-40 rounded-lg" />
        <Skeleton className="h-11 w-[103px] rounded-lg" />
      </div>
    </div>
  );
}
