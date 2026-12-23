import { Suspense } from 'react';

import { LimitedOffers, LimitedOffersSkeleton } from '@/features/product/components/admin/LimitedOffers';

export const metadata = {
  title: 'Limited Time Offers | Admin',
};

export default function LimitedOffersPage() {
  return (
    <Suspense fallback={<LimitedOffersSkeleton />}>
      <LimitedOffers />
    </Suspense>
  );
}
