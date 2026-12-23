import { notFound } from 'next/navigation';
import { connection } from 'next/server';

import { Skeleton } from '@/components/ui/skeleton';
import OrderDetailView from '@/features/order/components/admin/OrderDetailView';
import { trackNocParcel } from '@/features/order/order-courier';
import { getOrderById, getOrderLogs, getCustomerOtherOrders } from '@/features/order/order-queries';
import { getAdminSettings } from '@/features/settings/settings-queries';
import { requireAdmin } from '@/features/user/user-guards';

/** Live courier events. The courier's server can take seconds, so the page does not wait for this. */
async function loadCourierEvents(order) {
  const trackingNumber = (order.nocParcelNo || order.trackingNumber || order.nocThirdPartyNo || '').trim();
  if (!trackingNumber) return [];

  try {
    const result = await trackNocParcel(trackingNumber, order.nocAccountId || 'portal_1');
    return result?.Response === 'success' && Array.isArray(result?.detail) ? result.detail : [];
  } catch {
    return []; // The timeline falls back to the last saved courier status.
  }
}

export async function AdminOrderDetail({ id }) {
  await connection();
  await requireAdmin({ permission: 'viewOrders' });

  const [order, logs, settings] = await Promise.all([
    getOrderById(id),
    getOrderLogs(id),
    getAdminSettings(),
  ]);

  if (!order) {
    notFound();
  }

  const courierEventsPromise = loadCourierEvents(order);

  // Fetch other orders by this customer phone number
  const customerOtherOrders = await getCustomerOtherOrders(order.customerPhone, order._id);

  return (
    <OrderDetailView
      order={order}
      logs={logs}
      customerOtherOrders={customerOtherOrders}
      courierEventsPromise={courierEventsPromise}
      enableSecondaryNoc={settings?.enableSecondaryNoc === true}
    />
  );
}

export function AdminOrderDetailSkeleton() {
  return (
    <div className="space-y-6 max-w-[1600px] mx-auto pb-12">
      {/* Top Header Skeleton */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between rounded-2xl bg-card border border-border/80 p-5">
        <div className="flex flex-wrap items-center gap-3">
          <Skeleton className="h-9 w-32 rounded-xl" />
          <Skeleton className="h-7 w-40 rounded-lg" />
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-6 w-28 rounded-full" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-9 w-28 rounded-xl" />
          <Skeleton className="h-9 w-28 rounded-xl" />
          <Skeleton className="h-9 w-24 rounded-xl" />
        </div>
      </div>

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Customer Card Skeleton */}
          <div className="rounded-2xl bg-card border border-border/80 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <Skeleton className="h-6 w-48 rounded-md" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Skeleton className="h-3 w-20 rounded-md" />
                <Skeleton className="h-5 w-36 rounded-md" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-3 w-20 rounded-md" />
                <Skeleton className="h-5 w-40 rounded-md" />
              </div>
              <div className="sm:col-span-2 space-y-2">
                <Skeleton className="h-3 w-24 rounded-md" />
                <Skeleton className="h-14 w-full rounded-xl" />
              </div>
            </div>
          </div>

          {/* Items Card Skeleton */}
          <div className="rounded-2xl bg-card border border-border/80 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <Skeleton className="h-6 w-36 rounded-md" />
              <Skeleton className="h-4 w-28 rounded-md" />
            </div>
            <div className="space-y-3">
              {Array.from({ length: 2 }).map((_, index) => (
                <div key={index} className="flex items-start gap-3 rounded-xl border border-border/70 p-4">
                  <Skeleton className="size-16 rounded-xl shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-48 rounded-md" />
                    <Skeleton className="h-3 w-24 rounded-md" />
                    <Skeleton className="h-4 w-32 rounded-md" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Payment Card Skeleton */}
          <div className="rounded-2xl bg-card border border-border/80 p-5 space-y-3">
            <Skeleton className="h-6 w-44 rounded-md border-b border-border/60 pb-3" />
            <div className="space-y-2">
              <div className="flex justify-between"><Skeleton className="h-4 w-24 rounded-md" /><Skeleton className="h-4 w-20 rounded-md" /></div>
              <div className="flex justify-between"><Skeleton className="h-4 w-28 rounded-md" /><Skeleton className="h-4 w-16 rounded-md" /></div>
              <div className="flex justify-between"><Skeleton className="h-5 w-32 rounded-md" /><Skeleton className="h-5 w-28 rounded-md" /></div>
            </div>
          </div>
        </div>

        {/* Right Column (5 Cols) Timeline Skeleton */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl bg-card border border-border/80 p-5 space-y-5">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <Skeleton className="h-6 w-48 rounded-md" />
              <Skeleton className="h-6 w-16 rounded-md" />
            </div>
            <Skeleton className="h-24 w-full rounded-xl" />
            <div className="space-y-4 pl-4 border-l-2 border-border/80">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="space-y-1.5 p-3 rounded-xl bg-muted/30">
                  <div className="flex justify-between"><Skeleton className="h-4 w-28 rounded-md" /><Skeleton className="h-3 w-16 rounded-md" /></div>
                  <Skeleton className="h-3 w-full rounded-md" />
                  <Skeleton className="h-3 w-24 rounded-md" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
