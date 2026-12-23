import { Suspense } from 'react';

import { AdminUsers, AdminUsersSkeleton } from '@/features/user/components/admin/AdminUsers';
import { parseAdminUsersSearchParams } from '@/features/user/user-search-params';

export const metadata = {
  title: 'User Management | Admin',
};

export default function AdminUsersPage({ searchParams }) {
  return (
    <Suspense fallback={<AdminUsersSkeleton />}>
      {searchParams.then((params) => (
        <AdminUsers {...parseAdminUsersSearchParams(params)} />
      ))}
    </Suspense>
  );
}
