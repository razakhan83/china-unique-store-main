import { Suspense } from 'react';
import AdminCategories, { AdminCategoriesSkeleton } from '@/features/category/components/admin/AdminCategories';

export default function AdminCategoriesPage() {
  return (
    <Suspense fallback={<AdminCategoriesSkeleton />}>
      <AdminCategories />
    </Suspense>
  );
}
