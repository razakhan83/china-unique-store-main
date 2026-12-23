import { Suspense } from 'react';

import { Campaigns, CampaignsSkeleton } from '@/features/product/components/admin/Campaigns';

export const metadata = {
  title: 'Special Offers & Campaigns | Admin',
};

export default function DiscountCampaignsPage() {
  return (
    <Suspense fallback={<CampaignsSkeleton />}>
      <Campaigns />
    </Suspense>
  );
}
