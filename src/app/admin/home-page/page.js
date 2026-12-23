import { Suspense } from 'react';
import AdminHomePageBuilder, { AdminHomePageBuilderSkeleton } from '@/features/home/components/admin/AdminHomePageBuilder';

export default function AdminHomePageBuilderPage() {
  return (
    <Suspense fallback={<AdminHomePageBuilderSkeleton />}>
      <AdminHomePageBuilder />
    </Suspense>
  );
}
