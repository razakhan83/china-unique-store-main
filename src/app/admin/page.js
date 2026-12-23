import { Suspense } from 'react';
import Link from 'next/link';
import { AlertTriangle, Box, Inbox, MessageSquare, Plus, Store, Trophy, Users } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { ErrorBoundary } from '@/components/ui/error-boundary';
import { DashboardGreeting, DashboardGreetingSkeleton, DashboardLoadError } from '@/features/dashboard/components/admin/DashboardGreeting';
import {
  DashboardLowStock,
  DashboardLowStockLink,
  DashboardLowStockLinkSkeleton,
  DashboardLowStockSkeleton,
  DashboardLowStockThreshold,
  DashboardLowStockThresholdSkeleton,
} from '@/features/dashboard/components/admin/DashboardLowStock';
import {
  DashboardRecentOrders,
  DashboardRecentOrdersCounts,
  DashboardRecentOrdersCountsSkeleton,
  DashboardRecentOrdersSkeleton,
} from '@/features/dashboard/components/admin/DashboardRecentOrders';
import { DashboardRecentReviews, DashboardRecentReviewsSkeleton } from '@/features/dashboard/components/admin/DashboardRecentReviews';
import { DashboardRevenueChart, DashboardRevenueChartSkeleton } from '@/features/dashboard/components/admin/DashboardRevenueChart';
import { DashboardOrderStatus, DashboardOrderStatusSkeleton, DashboardStats, DashboardStatsSkeleton } from '@/features/dashboard/components/admin/DashboardStats';
import { DashboardTopCustomers, DashboardTopCustomersSkeleton } from '@/features/dashboard/components/admin/DashboardTopCustomers';
import { DashboardTopProducts, DashboardTopProductsSkeleton } from '@/features/dashboard/components/admin/DashboardTopProducts';
import { DashboardTopVendors, DashboardTopVendorsSkeleton } from '@/features/dashboard/components/admin/DashboardTopVendors';
import { NeedsAttention, NeedsAttentionSkeleton } from '@/features/dashboard/components/admin/NeedsAttention';

export default function AdminDashboardPage() {
  return (
    <div className="admin-page-stack w-full gap-4">
      {/* Header Banner */}
      <div className="admin-surface rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-border/80 relative overflow-hidden bg-card">
        <div className="min-w-0">
          <Suspense fallback={<DashboardGreetingSkeleton />}>
            <DashboardGreeting />
          </Suspense>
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

      {/* Renders nothing unless the numbers failed to load, so it has no fallback. */}
      <Suspense>
        <DashboardLoadError />
      </Suspense>

      <ErrorBoundary title="The to-do list could not load">
        <Suspense fallback={<NeedsAttentionSkeleton />}>
          <NeedsAttention />
        </Suspense>
      </ErrorBoundary>

      {/* Top Level Stats */}
      <Suspense fallback={<DashboardStatsSkeleton />}>
        <DashboardStats />
      </Suspense>

      {/* Order Status Quick Access Cards */}
      <Suspense fallback={<DashboardOrderStatusSkeleton />}>
        <DashboardOrderStatus />
      </Suspense>

      {/* Row 2: Recent Orders & Top Products */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-[1.6fr_1.4fr] mb-4">
        <div className="flex flex-col gap-4">
          <div className="admin-surface rounded-[0.5rem] p-4 flex flex-col h-full">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/40 pb-4">
              <div className="flex items-center gap-2">
                <Inbox className="size-4 text-muted-foreground" />
                <h2 className="text-[13px] font-semibold text-foreground">Recent Orders</h2>
              </div>
              <Suspense fallback={<DashboardRecentOrdersCountsSkeleton />}>
                <DashboardRecentOrdersCounts />
              </Suspense>
            </div>

            <ErrorBoundary title="Recent orders could not load">
              <Suspense fallback={<DashboardRecentOrdersSkeleton />}>
                <DashboardRecentOrders />
              </Suspense>
            </ErrorBoundary>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="admin-surface rounded-[0.5rem] p-4 flex-1 h-full">
            <div className="mb-4 flex items-center gap-2">
              <Trophy className="size-4 text-muted-foreground" />
              <h2 className="text-[13px] font-semibold text-foreground">Top Performing Products</h2>
            </div>
            <ErrorBoundary title="Top products could not load">
              <Suspense fallback={<DashboardTopProductsSkeleton />}>
                <DashboardTopProducts />
              </Suspense>
            </ErrorBoundary>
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
              <Suspense fallback={<DashboardLowStockThresholdSkeleton />}>
                <DashboardLowStockThreshold />
              </Suspense>
            </div>
            <Suspense fallback={<DashboardLowStockLinkSkeleton />}>
              <DashboardLowStockLink />
            </Suspense>
          </div>

          <ErrorBoundary title="Low-stock products could not load">
            <Suspense fallback={<DashboardLowStockSkeleton />}>
              <DashboardLowStock />
            </Suspense>
          </ErrorBoundary>
        </div>
      </section>

      {/* Row 3: Mini Performance Chart & Top Vendors */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-[1.6fr_1.4fr] mb-4">
        <div className="flex flex-col gap-4">
          <div className="admin-surface flex flex-col rounded-[0.5rem] p-4 h-full">
            <ErrorBoundary title="The revenue chart could not load">
              <Suspense fallback={<DashboardRevenueChartSkeleton />}>
                <DashboardRevenueChart />
              </Suspense>
            </ErrorBoundary>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="admin-surface rounded-[0.5rem] p-4 flex-1 h-full">
            <div className="mb-4 flex items-center gap-2">
              <Store className="size-4 text-muted-foreground" />
              <h2 className="text-[13px] font-semibold text-foreground">Top Vendors</h2>
            </div>
            <ErrorBoundary title="Top vendors could not load">
              <Suspense fallback={<DashboardTopVendorsSkeleton />}>
                <DashboardTopVendors />
              </Suspense>
            </ErrorBoundary>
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
            <ErrorBoundary title="Recent reviews could not load">
              <Suspense fallback={<DashboardRecentReviewsSkeleton />}>
                <DashboardRecentReviews />
              </Suspense>
            </ErrorBoundary>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="admin-surface rounded-[0.5rem] p-4 flex-1 h-full">
            <div className="mb-4 flex items-center gap-2">
              <Users className="size-4 text-muted-foreground" />
              <h2 className="text-[13px] font-semibold text-foreground">Top Customers</h2>
            </div>
            <ErrorBoundary title="Top customers could not load">
              <Suspense fallback={<DashboardTopCustomersSkeleton />}>
                <DashboardTopCustomers />
              </Suspense>
            </ErrorBoundary>
          </div>
        </div>
      </section>
    </div>
  );
}
