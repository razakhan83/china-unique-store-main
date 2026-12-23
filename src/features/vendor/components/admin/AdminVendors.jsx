import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import AdminVendorsSection from '@/features/vendor/components/admin/AdminVendorsSection';
import { getVendors } from '@/features/vendor/vendor-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function AdminVendors() {
  await requireAdmin({ permission: 'viewProducts' });
  const vendors = await getVendors();

  return <AdminVendorsSection initialVendors={vendors} />;
}

export function AdminVendorsSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-start">
        <Skeleton className="h-8 w-full rounded-lg sm:w-48" />
        <Skeleton className="h-9 w-full max-md:h-11 sm:w-28" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_1.9fr]">
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <SkeletonLines className="border-b border-border bg-muted/40 px-3 py-2 text-[11px]" widths={['5rem']} />
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3 border-b border-border/70 px-4 py-3 last:border-b-0">
              <div className="min-w-0 flex-1 px-3 py-2">
                <SkeletonLines className="text-base" widths={['9rem']} />
                <SkeletonLines className="mt-1 text-xs" widths={['14rem']} />
              </div>
              <Skeleton className="size-8 shrink-0 rounded-lg" />
            </div>
          ))}
        </div>

        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <SkeletonLines className="border-b border-border bg-muted/40 px-3 py-2 text-[11px]" widths={['7rem']} />
          <div className="p-4">
            <div className="surface-card flex flex-col items-center rounded-2xl border border-dashed border-border/80 p-8 sm:p-12">
              <Skeleton className="mb-4 size-14 rounded-2xl" />
              <SkeletonLines className="w-32 text-base sm:text-lg" />
              <SkeletonLines className="mt-1.5 w-full max-w-sm text-xs leading-relaxed sm:text-sm sm:leading-relaxed" widths={['100%', '100%']} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
