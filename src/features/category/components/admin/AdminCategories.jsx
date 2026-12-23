import { Skeleton } from '@/components/ui/skeleton';
import { getAdminCategories } from '@/features/category/category-queries';
import AdminCategoriesClient from '@/features/category/components/admin/AdminCategoriesClient';
import { requireAdmin } from '@/features/user/user-guards';

export default async function AdminCategories() {
  await requireAdmin({ permission: 'viewProducts' });
  const initialCategories = await getAdminCategories();

  return <AdminCategoriesClient initialCategories={initialCategories} />;
}

function PageIntroSkeleton({ titleWidth = 'w-56', descriptionWidth = 'w-80', action = false }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex flex-col gap-2">
        <Skeleton className={`h-8 rounded-lg ${titleWidth}`} />
        <Skeleton className={`h-4 rounded-md ${descriptionWidth}`} />
      </div>
      {action ? <Skeleton className="h-10 w-36 rounded-xl" /> : null}
    </div>
  );
}

function FormFieldSkeleton({ tall = false }) {
  return (
    <div className="flex flex-col gap-2">
      <Skeleton className="h-4 w-28 rounded-md" />
      <Skeleton className={`rounded-xl ${tall ? 'h-24' : 'h-11'}`} />
    </div>
  );
}

export function AdminCategoriesSkeleton() {
  return (
    <div className="max-w-4xl pb-24 md:pb-0">
      <div className="flex flex-col gap-6">
        <PageIntroSkeleton titleWidth="w-36" descriptionWidth="w-[26rem]" />
        <div className="surface-card rounded-2xl p-5 md:p-6">
          <div className="grid gap-5 md:grid-cols-[1fr_auto]">
            <div className="flex flex-col gap-4">
              <FormFieldSkeleton />
              <div className="flex flex-col gap-2">
                <Skeleton className="h-4 w-28 rounded-md" />
                <div className="flex flex-wrap items-center gap-3">
                  <Skeleton className="h-12 w-36 rounded-xl" />
                  <Skeleton className="size-16 rounded-2xl" />
                </div>
              </div>
            </div>
            <div className="flex items-end">
              <Skeleton className="h-10 w-36 rounded-xl" />
            </div>
          </div>
        </div>
        <div className="surface-card rounded-2xl border border-border/70 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <Skeleton className="h-7 w-28 rounded-full" />
            <Skeleton className="h-4 w-72 max-w-full rounded-md" />
          </div>
        </div>
        <div className="flex flex-col gap-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="surface-card flex items-center gap-4 rounded-2xl p-4 shadow-[0_18px_40px_rgba(0,0,0,0.07)]">
              <Skeleton className="size-16 rounded-2xl" />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-32 rounded-md" />
                <Skeleton className="h-3 w-24 rounded-md" />
              </div>
              <div className="hidden md:block">
                <Skeleton className="h-4 w-12 rounded-md" />
              </div>
              <div className="flex items-center gap-3">
                <div className="flex flex-col items-end gap-2">
                  <Skeleton className="h-3 w-10 rounded-md" />
                  <Skeleton className="h-6 w-12 rounded-full" />
                </div>
                <Skeleton className="size-10 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
