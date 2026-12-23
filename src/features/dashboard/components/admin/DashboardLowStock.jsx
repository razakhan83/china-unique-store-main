import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Box } from 'lucide-react';

import { Skeleton } from '@/components/ui/skeleton';
import { getDashboardOverview } from '@/features/dashboard/dashboard-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function DashboardLowStock() {
  await requireAdmin();
  const { lowStockProducts, lowStockThreshold } = await getDashboardOverview();

  return lowStockProducts.length > 0 ? (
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
  );
}

export async function DashboardLowStockThreshold() {
  await requireAdmin();
  const { lowStockThreshold } = await getDashboardOverview();

  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
      Threshold: ≤ {lowStockThreshold} units
    </span>
  );
}

export async function DashboardLowStockLink() {
  await requireAdmin();
  const { summary, lowStockProducts } = await getDashboardOverview();

  return (
    <Link
      href="/admin/products?stock=low-stock"
      className="text-xs font-semibold text-amber-700 dark:text-amber-300 hover:underline flex items-center gap-1"
    >
      <span>View All Low-Stock ({summary.lowStockCount || lowStockProducts.length})</span>
      <ArrowRight className="size-3" />
    </Link>
  );
}

export function DashboardLowStockSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-border/80 bg-card shadow-2xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <Skeleton className="size-10 shrink-0 rounded-md" />
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-3 w-24 rounded-md" />
              <Skeleton className="h-3 w-14 rounded-md" />
            </div>
          </div>
          <Skeleton className="h-5 w-12 shrink-0 rounded" />
        </div>
      ))}
    </div>
  );
}

export function DashboardLowStockThresholdSkeleton() {
  return <Skeleton className="h-[21px] w-28 rounded" />;
}

export function DashboardLowStockLinkSkeleton() {
  return <Skeleton className="h-4 w-36 rounded" />;
}
