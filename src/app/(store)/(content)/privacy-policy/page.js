import { Suspense } from 'react';
import { StoreCustomPage, StoreCustomPageSkeleton } from '@/features/settings/components/StoreCustomPage';
import { getTextPageMetadata } from '@/features/settings/settings-metadata';

export function generateMetadata() {
  return getTextPageMetadata('privacy-policy', 'Privacy Policy');
}

export default function PrivacyPolicyPage() {
  return (
    <Suspense fallback={<StoreCustomPageSkeleton />}>
      <StoreCustomPage slug="privacy-policy" />
    </Suspense>
  );
}
