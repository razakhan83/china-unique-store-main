import Image from 'next/image';

import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import { PageIntroSkeleton } from '@/features/settings/components/admin/settingsShared';
import { requireAdmin } from '@/features/user/user-guards';

export async function AdminDarkModeSettings() {
  await requireAdmin({ permission: 'manageSettings' });

  return (
    <div className="w-full">
      <div className="mb-6">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">Appearance & Dark Mode</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Configure storefront and admin visual appearance preferences.
        </p>
      </div>
      <div className="surface-card rounded-2xl p-8 flex flex-col items-center justify-center min-h-[360px] border border-dashed border-border text-center">
        <div className="mb-6 flex items-center justify-center">
          <Image
            src="/undraw_dark-mode_lot3.svg"
            alt="Dark Mode Illustration"
            width={200}
            height={160}
            className="h-auto w-[180px] sm:w-[220px] object-contain select-none opacity-95"
            preload
          />
        </div>
        <div className="text-center max-w-sm">
          <p className="font-semibold text-base text-foreground">Theme & Display Settings</p>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1.5 leading-relaxed">
            The storefront currently adapts to the user&apos;s system preference automatically. Granular theme override controls are rolling out soon.
          </p>
        </div>
      </div>
    </div>
  );
}

export function AdminDarkModeSettingsSkeleton() {
  return (
    <div className="w-full">
      <div className="mb-6">
        <PageIntroSkeleton titleWidth="w-72 max-w-full" descriptionWidth="w-96 max-w-full" />
      </div>
      <div className="surface-card rounded-2xl p-8 flex flex-col items-center justify-center min-h-[360px] border border-dashed border-border">
        <Skeleton className="mb-6 aspect-square w-[180px] rounded-2xl sm:w-[220px]" />
        <div className="w-full max-w-sm">
          <Skeleton className="mx-auto my-1 h-4 w-52 max-w-full" />
          <SkeletonLines className="mt-1.5 text-xs leading-relaxed sm:text-sm sm:leading-relaxed" widths={['100%', '100%', '60%']} />
        </div>
      </div>
    </div>
  );
}
