import Image from 'next/image';
import Link from 'next/link';
import { Box, ChevronLeft, ChevronRight } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import { getAdminTopProductsPage } from '@/features/product/product-queries';
import { requireAdmin } from '@/features/user/user-guards';

const PAGE_SIZE = 20;

/** Best sellers by units sold. */
export async function AdminTopProducts({ page }) {
  await requireAdmin({ permission: 'viewReports' });

  const data = await getAdminTopProductsPage({ page, limit: PAGE_SIZE });

  return (
    <div className="admin-surface rounded-xl border border-border/60">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <TopProductsHead />
          <tbody className="divide-y divide-border/60">
            {data.items.map((product, i) => {
              const rank = (page - 1) * PAGE_SIZE + i + 1;
              return (
                <tr key={product._id} className="transition-colors hover:bg-muted/30">
                  <td className="px-4 py-3 text-center text-muted-foreground font-medium text-[13px]">#{rank}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative size-10 shrink-0 overflow-hidden rounded-md border border-border/50 bg-muted flex items-center justify-center">
                        {product.image ? (
                          <Image src={product.image} alt={product.name} fill className="object-cover" sizes="40px" />
                        ) : (
                          <Box className="size-4 text-muted-foreground" />
                        )}
                      </div>
                      <div className="flex flex-col min-w-0">
                        <Link href={`/admin/products/edit/${product.actualProductId}`} className="font-medium text-[13px] text-foreground hover:underline truncate max-w-[200px] sm:max-w-[300px]">
                          {product.name}
                        </Link>
                        <span className="text-[11px] text-muted-foreground">{product.StockStatus}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-[13px]">
                     Rs. {product.currentPrice?.toLocaleString('en-PK')}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <Badge variant={product.showOnStore ? 'default' : 'secondary'} className="text-[10px]">
                      {product.showOnStore ? 'Live' : 'Draft'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums text-[14px] text-foreground">
                    {product.totalSold}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-[13px] text-muted-foreground">
                    Rs. {product.revenue?.toLocaleString('en-PK')}
                  </td>
                </tr>
              );
            })}
            {data.items.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                  No sales data found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      
      {/* Pagination */}
      {data.totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between border-t border-border/60 px-4 py-3 gap-3">
          <p className="text-[12px] text-muted-foreground">
            Showing <span className="font-medium text-foreground">{(page - 1) * PAGE_SIZE + 1}</span> to <span className="font-medium text-foreground">{Math.min(page * PAGE_SIZE, data.total)}</span> of{' '}
            <span className="font-medium text-foreground">{data.total}</span> products
          </p>
          <div className="flex items-center gap-2">
            {page > 1 ? (
              <Button variant="outline" size="sm" className="h-8 text-[12px]" nativeButton={false} render={<Link href={`/admin/top-performing-products?page=${page - 1}`} />}>
                <ChevronLeft className="size-3.5 mr-1" />
                Previous
              </Button>
            ) : (
              <Button variant="outline" size="sm" className="h-8 text-[12px]" disabled>
                <ChevronLeft className="size-3.5 mr-1" />
                Previous
              </Button>
            )}
            {page < data.totalPages ? (
              <Button variant="outline" size="sm" className="h-8 text-[12px]" nativeButton={false} render={<Link href={`/admin/top-performing-products?page=${page + 1}`} />}>
                Next
                <ChevronRight className="size-3.5 ml-1" />
              </Button>
            ) : (
              <Button variant="outline" size="sm" className="h-8 text-[12px]" disabled>
                Next
                <ChevronRight className="size-3.5 ml-1" />
              </Button>
            )}

          </div>
        </div>
      )}
    </div>
  );
}

function TopProductsHead() {
  return (
    <thead className="border-b border-border/60 bg-muted/30">
      <tr>
        <th className="px-4 py-3 font-medium text-muted-foreground w-16">Rank</th>
        <th className="px-4 py-3 font-medium text-muted-foreground">Product</th>
        <th className="px-4 py-3 font-medium text-muted-foreground text-right">Price</th>
        <th className="px-4 py-3 font-medium text-muted-foreground text-center">Status</th>
        <th className="px-4 py-3 font-medium text-muted-foreground text-right">Units Sold</th>
        <th className="px-4 py-3 font-medium text-muted-foreground text-right">Est. Revenue</th>
      </tr>
    </thead>
  );
}

export function AdminTopProductsSkeleton() {
  return (
    <div className="admin-surface rounded-xl border border-border/60">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <TopProductsHead />
          <tbody className="divide-y divide-border/60">
            {Array.from({ length: 8 }).map((_, index) => (
              <tr key={index}>
                <td className="px-4 py-3"><Skeleton className="mx-auto h-3 w-6" /></td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-10 shrink-0 rounded-md" />
                    <div>
                      <SkeletonLines className="w-40 text-[13px] sm:w-60" />
                      <SkeletonLines className="w-16 text-[11px]" />
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3"><Skeleton className="ml-auto h-3 w-16" /></td>
                <td className="px-4 py-3"><Skeleton className="mx-auto h-6 w-12" /></td>
                <td className="px-4 py-3"><Skeleton className="ml-auto h-3 w-8" /></td>
                <td className="px-4 py-3"><Skeleton className="ml-auto h-3 w-20" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
