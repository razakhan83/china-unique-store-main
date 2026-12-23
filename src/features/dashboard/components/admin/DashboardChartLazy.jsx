'use client';

import dynamic from 'next/dynamic';

// This boundary must live in a Client Component: next/dynamic called from a
// Server Component does not split client code, so recharts would ship upfront.
const DashboardChartLazy = dynamic(() => import('@/features/dashboard/components/admin/DashboardChart'), {
  ssr: false,
  loading: () => <div className="h-[320px] w-full animate-pulse rounded-lg bg-muted/40" />,
});

export default DashboardChartLazy;
