import { PageIntroSkeleton, SummaryCardSkeleton, FilterToolbarSkeleton, TableSkeleton } from '@/components/admin/AdminSkeletons';
import AdminReviewsClient from '@/features/review/components/admin/AdminReviewsClient';
import { getAdminReviewsPage } from '@/features/review/review-queries';
import { requireAdmin } from '@/features/user/user-guards';

export default async function AdminReviews({ search, page }) {
  await requireAdmin({ permission: 'viewProducts' });
  const result = await getAdminReviewsPage({ search, page, limit: 12 });

  return (
    <AdminReviewsClient
      initialReviews={result.items}
      total={result.total}
      totalPages={result.totalPages}
      currentPage={result.page}
      initialSearchQuery={result.searchTerm}
      summary={result.summary}
    />
  );
}

export function AdminReviewsSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <PageIntroSkeleton titleWidth="w-60" descriptionWidth="w-80" />
      <div className="grid gap-4 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <SummaryCardSkeleton key={index} />
        ))}
      </div>
      <FilterToolbarSkeleton filters={0} showActions={0} />
      <TableSkeleton rows={8} columns={6} minWidth="min-w-[900px]" />
    </div>
  );
}
