import { Suspense } from 'react';
import { AdminNotificationTemplates, AdminNotificationTemplatesSkeleton } from '@/features/settings/components/admin/AdminNotificationTemplates';

export const metadata = {
  title: 'Notification Templates | Admin',
};

export default function EmailSettingsPage() {
  return (
    <Suspense fallback={<AdminNotificationTemplatesSkeleton />}>
      <AdminNotificationTemplates />
    </Suspense>
  );
}
