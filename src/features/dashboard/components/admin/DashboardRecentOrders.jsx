import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import { Skeleton } from '@/components/ui/skeleton';
import { getDashboardOverview } from '@/features/dashboard/dashboard-queries';
import { normalizeOrderStatus } from '@/features/order/order-status';
import { requireAdmin } from '@/features/user/user-guards';

function getDashboardStatusBadgeClass(status) {
  const s = normalizeOrderStatus(status);
  if (s === 'Order Confirmed' || s === 'Shipped' || s === 'Out For Delivery' || s === 'Delivered') {
    return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20';
  }
  if (s === 'In Process' || s === 'Packed') {
    return 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20';
  }
  if (s === 'Returned' || s === 'Cancelled') {
    return 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20';
  }
  return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20';
}

const adminTimestamp = new Intl.DateTimeFormat('en-PK', {
  timeZone: 'Asia/Karachi',
  dateStyle: 'medium',
  timeStyle: 'short',
});

function formatAdminTimestamp(value) {
  return adminTimestamp.format(new Date(value));
}

export async function DashboardRecentOrders() {
  await requireAdmin();
  const { recentOrders } = await getDashboardOverview();

  return (
    <>
      <div className="flex-1">
        {recentOrders.length ? (
          <div className="flex flex-col divide-y divide-border/60">
            {recentOrders.map((order) => (
              <Link key={order._id} href={`/admin/orders/${order._id}`} className="flex items-center justify-between gap-2 py-2.5 transition-colors hover:bg-muted/30 -mx-2 px-2 rounded-md">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-[13px] font-semibold text-foreground truncate">{order.customerName}</p>
                    <span className={`inline-flex items-center rounded text-[10px] font-bold px-2 py-0.5 border shadow-2xs ${getDashboardStatusBadgeClass(order.status)}`}>
                      {normalizeOrderStatus(order.status)}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{order.orderId}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[13px] font-bold text-foreground tabular-nums">Rs. {order.totalAmount.toLocaleString('en-PK')}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{formatAdminTimestamp(order.createdAt)}</p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="py-6 text-center text-[12px] text-muted-foreground">
            No orders found.
          </div>
        )}
      </div>

      {recentOrders.length > 0 && (
        <Link href="/admin/orders" className="mt-3 flex items-center justify-center gap-1.5 rounded-md border border-border/60 bg-muted/20 px-3 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
          View All Orders
          <ArrowRight className="size-3" />
        </Link>
      )}
    </>
  );
}

/** Today's and open order counts, beside the panel title. */
export async function DashboardRecentOrdersCounts() {
  await requireAdmin();
  const { summary } = await getDashboardOverview();

  return (
    <div className="flex items-center gap-3">
      <div className="flex flex-col items-end">
          <p className="text-[15px] font-bold tabular-nums leading-none text-foreground">{summary.dailyConfirmedOrders}</p>
          <p className="text-[10px] text-muted-foreground mt-1 uppercase tracking-widest font-medium">Today</p>
      </div>
      <div className="h-6 w-px bg-border/80"></div>
      <div className="flex flex-col items-end">
          <p className="text-[15px] font-bold tabular-nums leading-none text-emerald-700 dark:text-emerald-400">{summary.pendingOrders}</p>
          <p className="text-[10px] text-muted-foreground mt-1 uppercase tracking-widest font-medium">Order Confirmed</p>
      </div>
    </div>
  );
}

export function DashboardRecentOrdersSkeleton() {
  return (
    <>
      <div className="flex-1">
        <div className="flex flex-col divide-y divide-border/60">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex items-center justify-between gap-2 py-2.5 -mx-2 px-2">
              <div className="min-w-0 flex-1 flex flex-col gap-1.5">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-32 rounded-md" />
                  <Skeleton className="h-4 w-16 rounded-full" />
                </div>
                <Skeleton className="h-3 w-20 rounded-md" />
              </div>
              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <Skeleton className="h-4 w-20 rounded-md" />
                <Skeleton className="h-3 w-16 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <Skeleton className="mt-3 h-9 w-full rounded-md" />
    </>
  );
}

export function DashboardRecentOrdersCountsSkeleton() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex flex-col items-end gap-1.5">
          <Skeleton className="h-4 w-8 rounded-md" />
          <Skeleton className="h-2 w-12 rounded-md" />
      </div>
      <div className="h-6 w-px bg-border/80"></div>
      <div className="flex flex-col items-end gap-1.5">
          <Skeleton className="h-4 w-8 rounded-md" />
          <Skeleton className="h-2 w-16 rounded-md" />
      </div>
    </div>
  );
}
