import { Suspense } from 'react';
import { StoreCustomPage, StoreCustomPageSkeleton } from '@/features/settings/components/StoreCustomPage';
import { getTextPageMetadata } from '@/features/settings/settings-metadata';

export function generateMetadata() {
  return getTextPageMetadata('refund-policy', 'Refund Policy');
}

export default function RefundPolicyPage() {
  return (
    <Suspense fallback={<StoreCustomPageSkeleton hasLongDescription />}>
      <StoreCustomPage slug="refund-policy" />
    </Suspense>
  );
}
