import { Suspense } from 'react';
import { StoreCustomPage, StoreCustomPageSkeleton } from '@/features/settings/components/StoreCustomPage';
import { getTextPageMetadata } from '@/features/settings/settings-metadata';

export function generateMetadata() {
  return getTextPageMetadata('terms-of-service', 'Terms of Service');
}

export default function TermsOfServicePage() {
  return (
    <Suspense fallback={<StoreCustomPageSkeleton />}>
      <StoreCustomPage slug="terms-of-service" />
    </Suspense>
  );
}
