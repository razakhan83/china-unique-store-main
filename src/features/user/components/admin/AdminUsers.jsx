import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import AdminUsersClient from '@/features/user/components/admin/AdminUsersClient';
import { requireAdmin } from '@/features/user/user-guards';
import { getAdminUsersPage } from '@/features/user/user-queries';

export async function AdminUsers({ search, status, type, page }) {
  await requireAdmin({ permission: 'viewCustomers' });
  const result = await getAdminUsersPage({ search, status, type, page, limit: 12 });

  return (
    <AdminUsersClient
      initialUsers={result.items}
      total={result.total}
      totalPages={result.totalPages}
      currentPage={result.page}
      initialSearchQuery={result.searchTerm}
      initialStatusFilter={result.status}
      initialTypeFilter={result.type}
      summary={result.summary}
    />
  );
}

export function AdminUsersSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <PageIntroSkeleton titleWidth="w-52" descriptionWidth="w-[30rem]" />
      <div className="flex flex-wrap gap-2">
        <Skeleton className="h-10 w-32 rounded-xl" />
        <Skeleton className="h-10 w-28 rounded-xl" />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <SummaryCardSkeleton />
        <SummaryCardSkeleton />
        <SummaryCardSkeleton accent />
      </div>
      <FilterToolbarSkeleton filters={1} showActions={1} />
      <TableSkeleton rows={8} columns={5} minWidth="min-w-[900px]" />
      <div className="flex items-start gap-4 rounded-xl border border-border bg-muted/40 p-4">
        <Skeleton className="size-9 rounded-lg" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-4 w-24 rounded-md" />
          <Skeleton className="h-4 w-full rounded-md" />
          <Skeleton className="h-4 w-5/6 rounded-md" />
        </div>
      </div>
    </div>
  );
}

function PageIntroSkeleton({ titleWidth = 'w-56', descriptionWidth = 'w-80', action = false }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex flex-col gap-2">
        <Skeleton className={`h-8 rounded-lg ${titleWidth}`} />
        <Skeleton className={`h-4 rounded-md ${descriptionWidth}`} />
      </div>
      {action ? <Skeleton className="h-10 w-36 rounded-xl" /> : null}
    </div>
  );
}

function SummaryCardSkeleton({ accent = false }) {
  return (
    <Card className={accent ? 'border-none bg-destructive/6 shadow-none' : 'border-none shadow-none'}>
      <CardHeader className="flex flex-col gap-2 pb-2">
        <Skeleton className={`h-4 rounded-md ${accent ? 'w-32' : 'w-28'}`} />
        <Skeleton className={`h-10 rounded-lg ${accent ? 'w-16' : 'w-20'}`} />
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-2">
          <Skeleton className="size-3 rounded-full" />
          <Skeleton className="h-3 w-36 rounded-md" />
        </div>
      </CardContent>
    </Card>
  );
}

function FilterToolbarSkeleton({ withSearch = true, filters = 2, showDateRange = false, showActions = 1 }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-sm lg:flex-row lg:items-center">
      <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
        {withSearch ? <Skeleton className="h-10 flex-1 rounded-xl" /> : null}
        {showDateRange ? (
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-10 w-40 rounded-lg" />
            <Skeleton className="h-10 w-40 rounded-lg" />
          </div>
        ) : null}
        {Array.from({ length: filters }).map((_, index) => (
          <Skeleton key={index} className="h-10 w-36 rounded-xl" />
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: showActions }).map((_, index) => (
          <Skeleton key={index} className="h-10 w-28 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

function TableSkeleton({ rows = 6, columns = 6, header = true, minWidth = 'min-w-[850px]' }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="overflow-x-auto">
        <div className={`w-full ${minWidth}`}>
          {header ? (
            <div className="grid grid-cols-1 gap-3 border-b border-border bg-muted/50 px-6 py-4 sm:grid-cols-6">
              {Array.from({ length: columns }).map((_, index) => (
                <Skeleton key={index} className="h-3 w-20 rounded-md" />
              ))}
            </div>
          ) : null}
          <div className="flex flex-col">
            {Array.from({ length: rows }).map((_, index) => (
              <div
                key={index}
                className="grid grid-cols-1 gap-3 border-b border-border px-6 py-4 last:border-b-0 sm:grid-cols-6"
              >
                {Array.from({ length: columns }).map((__, cellIndex) => (
                  <Skeleton
                    key={cellIndex}
                    className={`h-4 rounded-md ${cellIndex === 0 ? 'w-28' : cellIndex === columns - 1 ? 'w-24' : 'w-20'}`}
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
