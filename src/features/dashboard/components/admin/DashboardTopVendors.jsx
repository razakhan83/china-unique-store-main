import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import { Skeleton } from '@/components/ui/skeleton';
import { getDashboardOverview } from '@/features/dashboard/dashboard-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function DashboardTopVendors() {
  await requireAdmin();
  const { topVendors } = await getDashboardOverview();

  return (
    <>
      {topVendors.length > 0 ? (
        <div className="flex flex-col divide-y divide-border/60">
          {topVendors.map((vendor) => (
            <div key={`${vendor.vendorId || vendor.name}`} className="flex items-center justify-between py-2">
              <p className="text-[13px] font-medium text-foreground">{vendor.name}</p>
              <p className="text-[12px] text-muted-foreground">
                 <span className="font-medium text-foreground">{vendor.totalLiveItems}</span> Items
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="py-2 text-center text-[12px] text-muted-foreground">
          No vendors yet.
        </div>
      )}
      {topVendors?.length > 0 && (
        <Link href="/admin/vendors" className="mt-3 flex items-center justify-center gap-1.5 rounded-md border border-border/60 bg-muted/20 px-3 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
          View All Vendors
          <ArrowRight className="size-3" />
        </Link>
      )}
    </>
  );
}

export function DashboardTopVendorsSkeleton() {
  return (
    <>
      <div className="flex flex-col divide-y divide-border/60">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex items-center justify-between py-2">
            <Skeleton className="h-4 w-28 rounded-md" />
            <Skeleton className="h-3 w-16 rounded-md" />
          </div>
        ))}
      </div>
      <Skeleton className="mt-3 h-9 w-full rounded-md" />
    </>
  );
}
