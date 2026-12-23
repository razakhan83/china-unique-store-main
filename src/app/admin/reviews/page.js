import { Suspense } from 'react';
import AdminReviews, { AdminReviewsSkeleton } from '@/features/review/components/admin/AdminReviews';

export const metadata = {
  title: 'Review Management | Admin',
};

export default function AdminReviewsPage({ searchParams }) {
  return (
    <Suspense fallback={<AdminReviewsSkeleton />}>
      {searchParams.then(({ search, page }) => (
        <AdminReviews search={String(search || '').trim()} page={Math.max(1, Number(page) || 1)} />
      ))}
    </Suspense>
  );
}
