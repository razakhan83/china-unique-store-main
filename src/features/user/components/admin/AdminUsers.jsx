import { PageIntroSkeleton, SummaryCardSkeleton, FilterToolbarSkeleton, TableSkeleton } from '@/components/admin/AdminSkeletons';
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
