import { Suspense } from 'react';

import { LiveTraffic, LiveTrafficSkeleton } from '@/features/analytics/components/admin/LiveTraffic';

export default function LiveTrafficPage() {
  return (
    <Suspense fallback={<LiveTrafficSkeleton />}>
      <LiveTraffic />
    </Suspense>
  );
}
