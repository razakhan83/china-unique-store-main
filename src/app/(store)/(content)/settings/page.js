import { Suspense } from 'react';

import { UserSettings, UserSettingsSkeleton } from '@/features/user/components/UserSettings';

export const metadata = {
  title: 'User Settings',
  description: 'Manage your profile and delivery preferences.',
  robots: { index: false, follow: false },
};

export default function SettingsPage() {
  return (
    <main className="min-h-screen bg-background" data-store-reveal>
      <Suspense fallback={<UserSettingsSkeleton />}>
        <div className="store-fade">
          <UserSettings />
        </div>
      </Suspense>
    </main>
  );
}
