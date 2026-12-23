import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import { Skeleton } from '@/components/ui/skeleton';
import { getDashboardOverview } from '@/features/dashboard/dashboard-queries';
import { requireAdmin } from '@/features/user/user-guards';
import { withKeys } from '@/lib/withKeys';

export async function DashboardTopCustomers() {
  await requireAdmin();
  const { topCustomers } = await getDashboardOverview();

  return (
    <>
      {topCustomers?.length > 0 ? (
        <div className="flex flex-col divide-y divide-border/60">
          {withKeys(topCustomers, (customer) => customer._id || customer.phone || customer.email).map(({ item: customer, key }) => (
            <div key={key} className="flex items-center justify-between py-3 gap-3">
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-foreground truncate">{customer.name || 'Anonymous'}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5 truncate">{customer.email || customer.phone || 'No contact info'}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[14px] font-bold text-foreground tabular-nums">Rs. {customer.totalSpent?.toLocaleString('en-PK')}</p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{customer.ordersCount} {customer.ordersCount === 1 ? 'Order' : 'Orders'}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="py-4 text-center text-[12px] text-muted-foreground">
          No customer data available yet.
        </div>
      )}
      {topCustomers?.length > 0 && (
        <Link href="/admin/users" className="mt-3 flex items-center justify-center gap-1.5 rounded-md border border-border/60 bg-muted/20 px-3 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
          View All Customers
          <ArrowRight className="size-3" />
        </Link>
      )}
    </>
  );
}

export function DashboardTopCustomersSkeleton() {
  return (
    <>
      <div className="flex flex-col divide-y divide-border/60">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex items-center justify-between py-3 gap-3">
            <div className="min-w-0 flex flex-col gap-1.5">
              <Skeleton className="h-4 w-32 rounded-md" />
              <Skeleton className="h-3 w-40 rounded-md" />
            </div>
            <div className="flex flex-col items-end gap-1.5 shrink-0">
              <Skeleton className="h-4 w-20 rounded-md" />
              <Skeleton className="h-2 w-12 rounded-md" />
            </div>
          </div>
        ))}
      </div>
      <Skeleton className="mt-3 h-9 w-full rounded-md" />
    </>
  );
}
