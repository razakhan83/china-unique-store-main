import { Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AlertTriangle, ArrowRight, Box, CircleDollarSign, ExternalLink, Images, Inbox, LayoutGrid, Settings, ShoppingBag, Store, Users, Plus, Trophy, Star, MessageSquare, FileText, CheckCircle2, Package, Truck } from 'lucide-react';

import dynamic from 'next/dynamic';
import { AdminDashboardSkeleton } from '@/components/AdminDashboardSkeleton';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getAdminDashboardData, getAdminChartData, getAdminTodo } from '@/lib/data';
import NeedsAttention from '@/components/admin/NeedsAttention';
import { hasPermission } from '@/lib/permissions';
import { normalizeOrderStatus } from '@/lib/order-status';
import { requireAdmin } from '@/lib/requireAdmin';
import { cn } from '@/lib/utils';

const DashboardChart = dynamic(() => import('@/components/admin/DashboardChart'), {
  loading: () => <div className="h-[320px] w-full animate-pulse rounded-lg bg-muted/40" />,
});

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

function formatAdminTimestamp(value) {
  return new Intl.DateTimeFormat('en-PK', {
    timeZone: 'Asia/Karachi',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function getGreeting() {
  const hour = Number(new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi', hour: 'numeric', hourCycle: 'h23' }));
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

const emptySummary = {
  totalOrders: 0,
  pendingOrders: 0,
  totalProducts: 0,
  liveProducts: 0,
  totalRevenue: 0,
  totalCustomers: 0,
  dailyConfirmedOrders: 0,
  draftOrders: 0,
  confirmedOrders: 0,
  shippedOrders: 0,
  outForDeliveryOrders: 0,
};

async function loadDashboardDataSafely() {
  try {
    return await getAdminDashboardData();
  } catch (error) {
    console.error('[admin/dashboard] failed to load dashboard summary', error);
    return {
      summary: emptySummary,
      recentOrders: [],
      topVendors: [],
      topProducts: [],
      topCustomers: [],
      recentReviews: [],
      hasError: true,
    };
  }
}

function DashboardChartSkeleton() {
  return (
    <div className="admin-surface flex h-[320px] flex-col rounded-[0.5rem] p-4">
      <Skeleton className="mb-4 h-4 w-40" />
      <Skeleton className="min-h-0 flex-1 rounded-lg" />
    </div>
  );
}

async function DashboardChartSection() {
  let chartData = [];
  try {
    const data = await getAdminChartData('monthly');
    chartData = Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('[admin/dashboard] failed to load chart', error);
  }

  return (
    <div className="admin-surface flex flex-col rounded-[0.5rem] p-4 h-full">
      <DashboardChart initialData={chartData} initialPeriod="monthly" />
    </div>
  );
}

export default async function AdminDashboardPage() {
  const session = await requireAdmin();

  return <DashboardContent session={session} />;
}

async function DashboardContent({ session }) {
  const {
    summary,
    recentOrders,
    topVendors,
    topProducts = [],
    topCustomers = [],
    recentReviews = [],
    lowStockProducts = [],
    lowStockThreshold = 5,
    hasError = false,
  } = await loadDashboardDataSafely();

  const todo = await getAdminTodo().catch((error) => {
    console.error('[admin/dashboard] failed to load the to-do list', error);
    return null;
  });

  const stats = [
    { value: `${summary.totalOrders}`, change: `${summary.pendingOrders} order confirmed` },
    { value: `Rs. ${summary.totalRevenue.toLocaleString('en-PK')}`, change: 'All-time sales' },
    { value: `${summary.totalProducts}`, change: `${summary.liveProducts} live in store` },
    { value: `${summary.totalCustomers}`, change: 'Verified Store Buyers' },
  ];

  return (
    <div className="admin-page-stack w-full gap-4">
      {/* Header Banner */}
      <div className="admin-surface rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-border/80 relative overflow-hidden bg-card">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            {getGreeting()}, {session?.user?.name?.split(' ')[0] || 'Admin'}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Here&apos;s what&apos;s happening with your store today.
          </p>
        </div>

        <div className="flex items-center gap-2 sm:shrink-0">
          <Link href="/admin/orders?createOrder=1">
            <Button size="sm" className="h-8 gap-1.5 px-3 text-xs font-semibold cursor-pointer">
              <Plus className="size-3.5" />
              <span>Create Order</span>
            </Button>
          </Link>
          <Link href="/admin/products/add">
            <Button variant="outline" size="sm" className="h-8 gap-1.5 px-3 text-xs font-medium cursor-pointer border-border">
              <Box className="size-3.5" />
              <span>Add Product</span>
            </Button>
          </Link>
        </div>
      </div>

      {hasError ? (
        <div className="admin-surface rounded-[0.5rem] border border-destructive/20 bg-destructive/5 p-3 text-[12px] text-destructive">
          Dashboard data could not be loaded completely. The admin panel shell is still available, and you can continue to other sections.
        </div>
      ) : null}

      <NeedsAttention
        todo={todo}
        canViewOrders={hasPermission(session, 'viewOrders')}
        canViewProducts={hasPermission(session, 'viewProducts')}
      />

      {/* Top Level Stats */}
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

      {/* Order Status Quick Access Cards */}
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
                    <ArrowRight className="size-3 text-muted-foreground/60 group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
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

      {/* Row 2: Recent Orders & Top Products */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-[1.6fr_1.4fr] mb-4">
        <div className="flex flex-col gap-4">
          <div className="admin-surface rounded-[0.5rem] p-4 flex flex-col h-full">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/40 pb-4">
              <div className="flex items-center gap-2">
                <Inbox className="size-4 text-muted-foreground" />
                <h2 className="text-[13px] font-semibold text-foreground">Recent Orders</h2>
              </div>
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
            </div>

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
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="admin-surface rounded-[0.5rem] p-4 flex-1 h-full">
            <div className="mb-4 flex items-center gap-2">
              <Trophy className="size-4 text-muted-foreground" />
              <h2 className="text-[13px] font-semibold text-foreground">Top Performing Products</h2>
            </div>
            {topProducts?.length > 0 ? (
              <div className="flex flex-col divide-y divide-border/60">
                {topProducts.map((product, index) => (
                  <div key={product._id} className="flex items-center justify-between py-3 gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative size-10 rounded-md border border-border/50 overflow-hidden bg-muted shrink-0 flex items-center justify-center">
                        {product.image ? (
                          <Image src={product.image} alt={product.name} fill className="object-cover" sizes="40px" />
                        ) : (
                          <Box className="size-4 text-muted-foreground" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-foreground truncate">{product.name}</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">Rank #{index + 1}</p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[14px] font-bold text-foreground tabular-nums">{product.totalSold}</p>
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Sold</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-4 text-center text-[12px] text-muted-foreground">
                No product data available yet.
              </div>
            )}
            {topProducts?.length > 0 && (
              <Link href="/admin/top-performing-products" className="mt-3 flex items-center justify-center gap-1.5 rounded-md border border-border/60 bg-muted/20 px-3 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                View All Products
                <ArrowRight className="size-3" />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Low-Stock Inventory Alerts Widget */}
      <section className="mb-4">
        <div className="admin-surface rounded-[0.5rem] p-4 border border-amber-500/30 bg-amber-500/5">
          <div className="mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-500/20 pb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-4 text-amber-600 dark:text-amber-400" />
              <h2 className="text-[13px] font-bold text-foreground">Low-Stock Alerts</h2>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                Threshold: ≤ {lowStockThreshold} units
              </span>
            </div>
            <Link
              href="/admin/products?stock=low-stock"
              className="text-xs font-semibold text-amber-700 dark:text-amber-300 hover:underline flex items-center gap-1"
            >
              <span>View All Low-Stock ({summary.lowStockCount || lowStockProducts.length})</span>
              <ArrowRight className="size-3" />
            </Link>
          </div>

          {lowStockProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {lowStockProducts.map((product) => (
                <div
                  key={product._id}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-border/80 bg-card shadow-2xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative size-10 rounded-md border border-border overflow-hidden bg-muted shrink-0 flex items-center justify-center">
                      {product.image ? (
                        <Image src={product.image} alt={product.name} fill className="object-cover" sizes="40px" />
                      ) : (
                        <Box className="size-4 text-muted-foreground" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate" title={product.name}>
                        {product.name}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Rs. {product.price.toLocaleString('en-PK')}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-block text-xs font-bold text-destructive bg-destructive/10 border border-destructive/20 px-1.5 py-0.5 rounded tabular-nums">
                      {product.stockQuantity} left
                    </span>
                    <div className="mt-1">
                      <Link
                        href={`/admin/products/edit/${product._id}`}
                        className="text-[10px] font-medium text-foreground underline hover:text-primary"
                      >
                        Restock
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-2 text-center text-xs text-muted-foreground">
              All live catalog items have healthy stock levels above {lowStockThreshold} units.
            </div>
          )}
        </div>
      </section>

      {/* Row 3: Mini Performance Chart & Top Vendors */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-[1.6fr_1.4fr] mb-4">
        <div className="flex flex-col gap-4">
          <Suspense fallback={<DashboardChartSkeleton />}>
            <DashboardChartSection />
          </Suspense>
        </div>

        <div className="flex flex-col gap-4">
          <div className="admin-surface rounded-[0.5rem] p-4 flex-1 h-full">
            <div className="mb-4 flex items-center gap-2">
              <Store className="size-4 text-muted-foreground" />
              <h2 className="text-[13px] font-semibold text-foreground">Top Vendors</h2>
            </div>
            {topVendors.length > 0 ? (
              <div className="flex flex-col divide-y divide-border/60">
                {topVendors.map((vendor) => (
                  <div key={`${vendor.vendorId || vendor.name}`} className="flex items-center justify-between py-2">
                    <p className="text-[13px] font-medium text-foreground">{vendor.name}</p>
                    <p className="text-[12px] text-muted-foreground">
                       <span className="font-medium text-foreground">{vendor.totalLiveItems}</span> Items
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-2 text-center text-[12px] text-muted-foreground">
                No vendors yet.
              </div>
            )}
            {topVendors?.length > 0 && (
              <Link href="/admin/vendors" className="mt-3 flex items-center justify-center gap-1.5 rounded-md border border-border/60 bg-muted/20 px-3 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                View All Vendors
                <ArrowRight className="size-3" />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Row 4: Recent Reviews & Top Customers */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-[1.6fr_1.4fr]">
        <div className="flex flex-col gap-4">
          <div className="admin-surface rounded-[0.5rem] p-4 flex-1 h-full">
            <div className="mb-4 flex items-center gap-2">
              <MessageSquare className="size-4 text-muted-foreground" />
              <h2 className="text-[13px] font-semibold text-foreground">Recent Reviews</h2>
            </div>
            {recentReviews?.length > 0 ? (
              <div className="flex flex-col divide-y divide-border/60">
                {recentReviews.map((review) => (
                  <div key={review._id} className="flex flex-col justify-center py-3 gap-1">
                    <div className="flex items-center justify-between min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <p className="text-[13px] font-medium text-foreground truncate">{review.userName}</p>
                        <span className="text-[10px] text-muted-foreground truncate hidden sm:inline-block">on {review.productName}</span>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0 text-yellow-500">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className={`size-3 ${i < review.rating ? 'fill-current' : 'fill-transparent text-muted-foreground/30'}`} />
                        ))}
                      </div>
                    </div>
                    {review.comment && (
                      <p className="text-[12px] text-muted-foreground line-clamp-2 mt-1">{review.comment}</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-4 text-center text-[12px] text-muted-foreground">
                No recent reviews found.
              </div>
            )}
            {recentReviews?.length > 0 && (
              <Link href="/admin/reviews" className="mt-3 flex items-center justify-center gap-1.5 rounded-md border border-border/60 bg-muted/20 px-3 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                View All Reviews
                <ArrowRight className="size-3" />
              </Link>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="admin-surface rounded-[0.5rem] p-4 flex-1 h-full">
            <div className="mb-4 flex items-center gap-2">
              <Users className="size-4 text-muted-foreground" />
              <h2 className="text-[13px] font-semibold text-foreground">Top Customers</h2>
            </div>
            {topCustomers?.length > 0 ? (
              <div className="flex flex-col divide-y divide-border/60">
                {topCustomers.map((customer, index) => (
                  <div key={index} className="flex items-center justify-between py-3 gap-3">
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-foreground truncate">{customer.name || 'Anonymous'}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5 truncate">{customer.email || customer.phone || 'No contact info'}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[14px] font-bold text-foreground tabular-nums">Rs. {customer.totalSpent?.toLocaleString('en-PK')}</p>
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{customer.ordersCount} {customer.ordersCount === 1 ? 'Order' : 'Orders'}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-4 text-center text-[12px] text-muted-foreground">
                No customer data available yet.
              </div>
            )}
            {topCustomers?.length > 0 && (
              <Link href="/admin/users" className="mt-3 flex items-center justify-center gap-1.5 rounded-md border border-border/60 bg-muted/20 px-3 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                View All Customers
                <ArrowRight className="size-3" />
              </Link>
            )}
          </div>
        </div>
      </section>

    </div>
  );
}
