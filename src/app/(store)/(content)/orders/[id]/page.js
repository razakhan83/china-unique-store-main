import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { ChevronLeft, Home, Truck } from 'lucide-react';
import Link from 'next/link';

import { authOptions } from '@/lib/auth';
import mongooseConnect from '@/lib/mongooseConnect';
import { getStoreSettings } from '@/lib/data';
import { getSiteUrl } from '@/lib/siteUrl';
import Order from '@/models/Order';
import { toCustomerOrderView } from '@/lib/customerOrderView';
import { isOrderOwnedByAccount } from '@/lib/orderOwnership';
import OrderDetailSkeleton from '@/components/OrderDetailSkeleton';
import OrderDetailsClient from './OrderDetailsClient';
import { Button } from '@/components/ui/button';

export const metadata = {
  title: 'Order Details',
  description: 'View your order status and invoice.',
  robots: { index: false, follow: false },
};

export default function SingleOrderPage({ params, searchParams }) {
  return (
    <Suspense fallback={<OrderDetailSkeleton />}>
      <div className="store-fade">
        <SingleOrderContent params={params} searchParams={searchParams} />
      </div>
    </Suspense>
  );
}

async function SingleOrderContent({ params, searchParams }) {
  const [{ id }, { token }] = await Promise.all([params, searchParams]);

  // 1. Fetch Order
  await mongooseConnect();
  const [orderDoc, session, settings] = await Promise.all([
    Order.findById(id).lean(),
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
