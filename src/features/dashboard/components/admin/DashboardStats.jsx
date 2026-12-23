import Link from 'next/link';
import { ArrowRight, Box, CheckCircle2, CircleDollarSign, FileText, Package, ShoppingBag, Truck, Users } from 'lucide-react';

import { Skeleton } from '@/components/ui/skeleton';
import { getDashboardOverview } from '@/features/dashboard/dashboard-queries';
import { requireAdmin } from '@/features/user/user-guards';

const statsConfig = [
  { title: 'Total Orders', icon: ShoppingBag, key: 'totalOrders' },
  { title: 'Total Revenue', icon: CircleDollarSign, key: 'totalRevenue' },
  { title: 'Total Products', icon: Box, key: 'totalProducts' },
  { title: 'Total Customers', icon: Users, key: 'totalCustomers' },
];

const orderStatusCards = [
  { title: 'Draft Orders', key: 'draftOrders', href: '/admin/orders?status=draft', icon: FileText },
  { title: 'Confirmed Orders', key: 'confirmedOrders', href: '/admin/orders?status=Order%20Confirmed', icon: CheckCircle2 },
  { title: 'Shipped', key: 'shippedOrders', href: '/admin/orders?status=Shipped', icon: Package },
  { title: 'Out For Delivery', key: 'outForDeliveryOrders', href: '/admin/orders?status=Out%20For%20Delivery', icon: Truck },
];

/** Store totals. */
export async function DashboardStats() {
  await requireAdmin();
  const { summary } = await getDashboardOverview();
  const stats = [
    { value: `${summary.totalOrders}`, change: `${summary.pendingOrders} order confirmed` },
    { value: `Rs. ${summary.totalRevenue.toLocaleString('en-PK')}`, change: 'All-time sales' },
    { value: `${summary.totalProducts}`, change: `${summary.liveProducts} live in store` },
    { value: `${summary.totalCustomers}`, change: 'Verified Store Buyers' },
  ];

  return (
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {statsConfig.map((stat, index) => {
        const Icon = stat.icon;
        return (
          <div key={stat.title} className="admin-surface rounded-[0.5rem] border-transparent p-3 sm:p-4 transition-colors hover:border-border">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] sm:text-[12px] font-medium text-muted-foreground line-clamp-1">{stat.title}</p>
                <h3 className="mt-0.5 text-lg sm:text-2xl font-bold tracking-[-0.02em] text-foreground tabular-nums">
                  {stats[index].value}
                </h3>
                {stats[index].change && (
                  <p className="mt-1 text-[11px] text-muted-foreground font-medium line-clamp-1">
                    {stats[index].change}
                  </p>
                )}
              </div>
              <div className="flex size-6 sm:size-8 items-center justify-center rounded-md bg-muted/50 text-foreground shrink-0 ml-2">
                <Icon className="size-3.5 sm:size-4 text-muted-foreground" />
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}

/** Orders per status, each linking to that filtered list. */
export async function DashboardOrderStatus() {
  await requireAdmin();
  const { summary } = await getDashboardOverview();

  return (
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {orderStatusCards.map((card) => {
        const Icon = card.icon;
        const count = Number(summary[card.key] || 0);

        return (
          <Link
            key={card.title}
            href={card.href}
            className="admin-surface group rounded-[0.5rem] border-transparent p-3 sm:p-4 transition-colors hover:border-border cursor-pointer block"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="text-[10px] sm:text-[12px] font-medium text-muted-foreground line-clamp-1 group-hover:text-foreground transition-colors">
                    {card.title}
                  </p>
                  <ArrowRight className="size-3 text-muted-foreground/60 group-hover:text-foreground group-hover:translate-x-0.5 transition" />
                </div>
                <h3 className="mt-0.5 text-lg sm:text-2xl font-bold tracking-[-0.02em] text-foreground tabular-nums">
                  {count}
                </h3>
              </div>
              <div className="flex size-6 sm:size-8 items-center justify-center rounded-md bg-muted/50 text-foreground shrink-0 ml-2 group-hover:bg-muted transition-colors">
                <Icon className="size-3.5 sm:size-4 text-muted-foreground group-hover:text-foreground transition-colors" />
              </div>
            </div>
          </Link>
        );
      })}
    </section>
  );
}

export function DashboardStatsSkeleton() {
  return (
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="admin-surface rounded-[0.5rem] border-transparent p-3 sm:p-4">
          <div className="flex items-start justify-between">
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-3 w-16 sm:w-20 rounded-md" />
              <Skeleton className="h-6 sm:h-8 w-24 rounded-md mt-0.5" />
            </div>
            <Skeleton className="size-6 sm:size-8 rounded-md shrink-0 ml-2" />
          </div>
        </div>
      ))}
    </section>
  );
}

export function DashboardOrderStatusSkeleton() {
  return (
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="admin-surface rounded-[0.5rem] border-transparent p-3 sm:p-4">
          <div className="flex items-start justify-between">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5">
                <Skeleton className="h-3 w-16 sm:w-20 rounded-md" />
                <Skeleton className="size-3 rounded" />
              </div>
              <Skeleton className="h-6 sm:h-8 w-14 rounded-md mt-0.5" />
            </div>
            <Skeleton className="size-6 sm:size-8 rounded-md shrink-0 ml-2" />
          </div>
        </div>
      ))}
    </section>
  );
}
