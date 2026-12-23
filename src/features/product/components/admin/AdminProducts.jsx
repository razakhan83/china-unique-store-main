import { Skeleton } from '@/components/ui/skeleton';
import AdminProductsClient from '@/features/product/components/admin/AdminProductsClient';
import { getAdminProductCategoryOptions, getAdminProductsPage } from '@/features/product/product-queries';
import { getAdminSettings } from '@/features/settings/settings-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function AdminProducts({ search, status, stock, category, sort, page }) {
  await requireAdmin({ permission: 'viewProducts' });

  const thresholdPromise = getAdminSettings().then((settings) => Number(settings?.lowStockThreshold ?? 5));

  const [result, categoryOptions, lowStockThreshold] = await Promise.all([
    getAdminProductsPage({
      search, status, stock, category, sort, page, limit: 12,
      // Only this filter needs the threshold, so other views do not wait for it.
      lowStockThreshold: stock === 'low-stock' ? await thresholdPromise : undefined,
    }),
    getAdminProductCategoryOptions(),
    thresholdPromise,
  ]);

  return (
    <AdminProductsClient
      initialProducts={result.items}
      total={result.total}
      totalPages={result.totalPages}
      currentPage={result.page}
      pageSize={result.limit}
      initialSearchQuery={result.searchTerm}
      initialStatusFilter={result.status}
      initialStockFilter={result.stock}
      initialCategoryFilter={result.category}
      initialSortOption={result.sort}
      categoryOptions={categoryOptions}
      summary={result.summary}
      lowStockThreshold={lowStockThreshold}
    />
  );
}

export function AdminProductsSkeleton() {
  return (
    <div className="pb-24 md:pb-0">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-8 rounded-lg w-32" />
            <Skeleton className="h-4 rounded-md w-40" />
          </div>
          <Skeleton className="h-10 w-36 rounded-xl" />
        </div>
        <div className="admin-surface rounded-[1.35rem] p-4">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-sm lg:flex-row lg:items-center">
              <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
                <Skeleton className="h-10 flex-1 rounded-xl" />
                <Skeleton className="h-10 w-36 rounded-xl" />
              </div>
              <div className="flex flex-wrap gap-2" />
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
              <Skeleton className="h-9 w-36 rounded-xl" />
              <Skeleton className="h-9 w-36 rounded-xl" />
              <Skeleton className="h-9 w-32 rounded-xl" />
            </div>
          </div>
        </div>
        <div className="hidden md:block">
          <TableSkeleton />
        </div>
        <CardListSkeleton />
      </div>
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="overflow-x-auto">
        <div className="w-full min-w-[1000px]">
          <div className="grid grid-cols-1 gap-3 border-b border-border bg-muted/50 px-6 py-4 sm:grid-cols-6">
            {Array.from({ length: 7 }).map((_, index) => (
              <Skeleton key={index} className="h-3 w-20 rounded-md" />
            ))}
          </div>
          <div className="flex flex-col">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="grid grid-cols-1 gap-3 border-b border-border px-6 py-4 last:border-b-0 sm:grid-cols-6"
              >
                {Array.from({ length: 7 }).map((__, cellIndex) => (
                  <Skeleton
                    key={cellIndex}
                    className={`h-4 rounded-md ${cellIndex === 0 ? 'w-28' : cellIndex === 6 ? 'w-24' : 'w-20'}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function CardListSkeleton() {
  return (
    <div className="flex flex-col gap-3 md:hidden">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="admin-surface rounded-[1.25rem] p-4">
          <div className="flex items-start gap-3">
            <Skeleton className="size-16 rounded-lg" />
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-4 w-40 rounded-md" />
                  <div className="flex flex-wrap gap-1.5">
                    <Skeleton className="h-5 w-16 rounded-full" />
                    <Skeleton className="h-5 w-20 rounded-full" />
                  </div>
                </div>
                <Skeleton className="size-8 rounded-lg" />
              </div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <Skeleton className="h-4 w-24 rounded-md" />
                  <Skeleton className="h-3 w-20 rounded-md" />
                </div>
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <Skeleton className="h-5 w-14 rounded-full" />
                </div>
              </div>
            </div>
          </div>
          <div className="mt-4 grid gap-3 rounded-lg border border-border bg-muted/20 p-3">
            {Array.from({ length: 3 }).map((__, lineIndex) => (
              <div key={lineIndex} className="flex items-center justify-between gap-3">
                <Skeleton className="h-3 w-20 rounded-md" />
                <Skeleton className="h-6 w-24 rounded-lg" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
