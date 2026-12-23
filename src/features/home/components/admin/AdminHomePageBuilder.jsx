import { Skeleton } from '@/components/ui/skeleton';
import HomePageBuilderClient from '@/features/home/components/admin/HomePageBuilderClient';
import { getAdminHomePageBuilderData } from '@/features/home/home-queries';
import { requireAdmin } from '@/features/user/user-guards';

export default async function AdminHomePageBuilder() {
  await requireAdmin({ permission: 'viewProducts' });
  const data = await getAdminHomePageBuilderData();

  return <HomePageBuilderClient initialSections={data.sections} availableCategories={data.categories} />;
}

function FormFieldSkeleton({ tall = false }) {
  return (
    <div className="flex flex-col gap-2">
      <Skeleton className="h-4 w-28 rounded-md" />
      <Skeleton className={`rounded-xl ${tall ? 'h-24' : 'h-11'}`} />
    </div>
  );
}

export function AdminHomePageBuilderSkeleton() {
  return (
    <div className="max-w-6xl pb-12 md:pb-0">
      <div className="sticky top-0 z-50 -mx-3 mb-3 border-b border-border/80 bg-background/95 px-3 py-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.06)] backdrop-blur supports-[backdrop-filter]:bg-background/85 sm:mx-0 sm:px-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Skeleton className="h-6 w-40 rounded-md" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-32 rounded-full" />
            <Skeleton className="h-9 w-36 rounded-full" />
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-col gap-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="surface-card rounded-2xl border border-border/70 p-3.5 shadow-[0_12px_28px_rgba(0,0,0,0.07)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Skeleton className="size-10 rounded-xl" />
                <Skeleton className="size-9 rounded-xl" />
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Skeleton className="h-4 w-36 rounded-md" />
                    <Skeleton className="h-5 w-20 rounded-full" />
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <Skeleton className="h-8 w-28 rounded-full" />
                <Skeleton className="size-8 rounded-xl" />
              </div>
            </div>
            <Skeleton className="my-3 h-px w-full" />
            <div className="flex flex-col gap-4">
              <FormFieldSkeleton />
              <FormFieldSkeleton tall />
              <div className="grid gap-3 xl:grid-cols-2">
                <div className="rounded-2xl border border-border bg-background/80 p-3">
                  <Skeleton className="h-40 rounded-xl" />
                  <div className="mt-3 grid gap-3">
                    <FormFieldSkeleton />
                    <FormFieldSkeleton />
                  </div>
                </div>
                <div className="rounded-2xl border border-border bg-background/80 p-3">
                  <Skeleton className="h-40 rounded-xl" />
                  <div className="mt-3 grid gap-3">
                    <FormFieldSkeleton />
                    <FormFieldSkeleton />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
