import { Suspense } from 'react';
import { AdminWhatsAppSettings, AdminWhatsAppSettingsSkeleton } from '@/features/settings/components/admin/AdminWhatsAppSettings';

export const metadata = {
  title: 'WhatsApp Settings | Admin',
};

export default function WhatsAppSettingsPage() {
  return (
    <Suspense fallback={<AdminWhatsAppSettingsSkeleton />}>
      <AdminWhatsAppSettings />
    </Suspense>
  );
}
