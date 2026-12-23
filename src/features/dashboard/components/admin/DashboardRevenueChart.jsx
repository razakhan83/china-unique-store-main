import { Skeleton } from '@/components/ui/skeleton';
import DashboardChart from '@/features/dashboard/components/admin/DashboardChartLazy';
import { getAdminChartData } from '@/features/dashboard/dashboard-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function DashboardRevenueChart() {
  await requireAdmin();

  let chartData = [];
  try {
    const data = await getAdminChartData('monthly');
    chartData = Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('[admin/dashboard] failed to load chart', error);
  }

  return <DashboardChart initialData={chartData} initialPeriod="monthly" />;
}

export function DashboardRevenueChartSkeleton() {
  return (
    <div className="flex h-[288px] flex-col">
      <Skeleton className="mb-4 h-4 w-40" />
      <Skeleton className="min-h-0 flex-1 rounded-lg" />
    </div>
  );
}
