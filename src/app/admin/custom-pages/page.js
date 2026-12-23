import { Suspense } from 'react';
import { AdminCustomPages, AdminCustomPagesSkeleton } from '@/features/settings/components/admin/AdminCustomPages';

export default function AdminCustomPagesPage() {
  return (
    <Suspense fallback={<AdminCustomPagesSkeleton />}>
      <AdminCustomPages />
    </Suspense>
  );
}
