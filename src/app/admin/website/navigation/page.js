import { Suspense } from 'react';
import { AdminNavigation, AdminNavigationSkeleton } from '@/features/settings/components/admin/AdminNavigation';

export const metadata = {
  title: 'Navigation & URL Redirects | Admin',
};

export default function NavigationPage() {
  return (
    <Suspense fallback={<AdminNavigationSkeleton />}>
      <AdminNavigation />
    </Suspense>
  );
}
