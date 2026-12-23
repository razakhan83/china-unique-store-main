import { Suspense } from 'react';
import { AboutUsPage, StoreCustomPageSkeleton } from '@/features/settings/components/StoreCustomPage';
import { getAboutUsMetadata } from '@/features/settings/settings-metadata';

export function generateMetadata() {
  return getAboutUsMetadata();
}

export default function Page() {
  return (
    <Suspense fallback={<StoreCustomPageSkeleton hasLongDescription hasImage />}>
      <AboutUsPage />
    </Suspense>
  );
}
