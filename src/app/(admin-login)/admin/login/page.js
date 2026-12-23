import { Suspense } from 'react';

import { AdminLogin } from '@/features/user/components/admin/AdminLogin';
import AdminLoginFormClient, { AdminLoginFormSkeleton } from '@/features/user/components/admin/AdminLoginFormClient';

export const metadata = {
  title: 'Admin Login',
};

export default function AdminLoginPage() {
  return (
    <AdminLogin>
      <Suspense fallback={<AdminLoginFormSkeleton />}>
        <AdminLoginFormClient />
      </Suspense>
    </AdminLogin>
  );
}
