import { Suspense } from 'react';
import { StoreCustomPage, StoreCustomPageSkeleton } from '@/features/settings/components/StoreCustomPage';
import { getTextPageMetadata } from '@/features/settings/settings-metadata';

export function generateMetadata() {
  return getTextPageMetadata('shipping-policy', 'Shipping Policy');
}

export default function ShippingPolicyPage() {
  return (
    <Suspense fallback={<StoreCustomPageSkeleton />}>
      <StoreCustomPage slug="shipping-policy" />
    </Suspense>
  );
}
