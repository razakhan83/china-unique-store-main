import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Box } from 'lucide-react';

import { Skeleton } from '@/components/ui/skeleton';
import { getDashboardOverview } from '@/features/dashboard/dashboard-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function DashboardTopProducts() {
  await requireAdmin();
  const { topProducts } = await getDashboardOverview();

  return (
    <>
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
    </>
  );
}

export function DashboardTopProductsSkeleton() {
  return (
    <>
      <div className="flex flex-col divide-y divide-border/60">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex items-center justify-between py-3 gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Skeleton className="size-10 rounded-md shrink-0" />
              <div className="flex flex-col gap-1.5">
                <Skeleton className="h-4 w-36 rounded-md" />
                <Skeleton className="h-3 w-12 rounded-md" />
              </div>
            </div>
            <div className="flex flex-col items-end gap-1.5 shrink-0">
              <Skeleton className="h-4 w-12 rounded-md" />
              <Skeleton className="h-2 w-8 rounded-md" />
            </div>
          </div>
        ))}
      </div>
      <Skeleton className="mt-3 h-9 w-full rounded-md" />
    </>
  );
}
