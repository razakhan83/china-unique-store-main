import { Skeleton } from '@/components/ui/skeleton';
import { getDashboardOverview } from '@/features/dashboard/dashboard-queries';
import { requireAdmin } from '@/features/user/user-guards';

function getGreeting() {
  const hour = Number(new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi', hour: 'numeric', hourCycle: 'h23' }));
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export async function DashboardGreeting() {
  const session = await requireAdmin();

  return (
    <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
      {getGreeting()}, {session?.user?.name?.split(' ')[0] || 'Admin'}
    </h1>
  );
}

/** Shown only when the dashboard numbers could not be read. */
export async function DashboardLoadError() {
  await requireAdmin();
  const { hasError = false } = await getDashboardOverview();
  if (!hasError) return null;

  return (
    <div className="admin-surface rounded-[0.5rem] border border-destructive/20 bg-destructive/5 p-3 text-[12px] text-destructive">
      Dashboard data could not be loaded completely. The admin panel shell is still available, and you can continue to other sections.
    </div>
  );
}

export function DashboardGreetingSkeleton() {
  return <Skeleton className="h-7 w-64 max-w-full rounded-md sm:h-8" />;
}
