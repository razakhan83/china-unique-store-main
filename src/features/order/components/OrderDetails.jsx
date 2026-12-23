import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { ChevronLeft, Home, Truck } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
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
    <main className="min-h-screen bg-background pb-20 pt-12">
      <div className="container mx-auto max-w-7xl px-4">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link 
              href="/orders" 
              className="group mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
            >
              <ChevronLeft className="size-4 transition-transform group-hover:-translate-x-0.5" />
              Back to My Orders
            </Link>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">Order Status</h1>
            <p className="mt-2 text-muted-foreground">Manage your shipment and download your invoice below.</p>
          </div>
          
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <Button render={<Link href="#shipment-tracking" />} nativeButton={false} className="h-11">
              <Truck className="size-4" />
              Track order
            </Button>
            <Button variant="outline" render={<Link href="/" />} nativeButton={false} className="h-11">
              <Home className="size-4" />
              Home
            </Button>
          </div>
        </div>

        <OrderDetailsClient order={order} invoiceBranding={invoiceBranding} />
        
        {!session && (
          <div className="mt-8 rounded-xl border border-accent/25 bg-accent/12 p-6 text-center">
            <p className="text-sm font-medium text-accent-foreground">
              Viewing as Guest. <Link href="/api/auth/signin" className="font-bold underline hover:text-foreground">Sign in</Link> to save this order to your account permanently.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}

/** Same cards and columns as the order page. */
export function OrderDetailsSkeleton() {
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
