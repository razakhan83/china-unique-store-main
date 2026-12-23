import { Suspense } from 'react';
import { AdminNotifications, AdminNotificationsSkeleton } from '@/features/notification/components/admin/AdminNotifications';

export default function NotificationsPage() {
  return (
    <Suspense fallback={<AdminNotificationsSkeleton />}>
      <AdminNotifications />
    </Suspense>
  );
}
