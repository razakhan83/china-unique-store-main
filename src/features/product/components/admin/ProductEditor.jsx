import { Skeleton } from '@/components/ui/skeleton';
import AddProductClient from '@/features/product/components/admin/AddProductClient';
import EditProductClient from '@/features/product/components/admin/EditProductClient';
import { getProductForEditor, getProductFormOptions } from '@/features/product/product-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function AddProduct() {
  await requireAdmin({ permission: 'viewProducts' });
  return <AddProductClient options={await getProductFormOptions()} />;
}

export async function EditProduct({ id }) {
  await requireAdmin({ permission: 'viewProducts' });

  const [product, options] = await Promise.all([
    getProductForEditor(id).catch((error) => {
      console.error('Failed to load the product to edit:', error);
      return null; // The client half says so and goes back to the list.
    }),
    getProductFormOptions(),
  ]);

  return <EditProductClient id={id} product={product} options={options} />;
}

export function ProductEditorSkeleton({ edit = false }) {
  return (
    <div className="mx-auto w-full max-w-6xl pb-10">
      <div className="mb-6 flex items-center gap-4 md:mb-8">
        <Skeleton className="size-9 rounded-xl" />
        <div className="flex flex-col gap-2">
          <Skeleton className={`h-8 rounded-lg ${edit ? 'w-44' : 'w-52'}`} />
          <Skeleton className="h-4 w-96 max-w-full rounded-md" />
        </div>
      </div>

      <div className="surface-card w-full rounded-xl p-4 shadow-lg md:p-8">
        <div className="flex flex-col gap-6">
          <FormFieldSkeleton />
          <div className="grid gap-4 md:grid-cols-2">
            <FormFieldSkeleton />
            <FormFieldSkeleton />
          </div>
          {!edit ? (
            <div className="rounded-xl border border-border bg-muted/35 p-4">
              <Skeleton className="h-3 w-24 rounded-md" />
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="flex flex-col gap-2">
                    <Skeleton className="h-3 w-20 rounded-md" />
                    <Skeleton className="h-5 w-16 rounded-md" />
                  </div>
                ))}
              </div>
            </div>
          ) : null}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-4 w-24 rounded-md" />
              <Skeleton className="h-4 w-28 rounded-md" />
            </div>
            <div className="flex min-h-[52px] flex-wrap gap-2 rounded-xl border border-border bg-muted/35 p-3">
              {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton key={index} className="h-8 w-24 rounded-lg" />
              ))}
            </div>
          </div>
          {!edit ? (
            <div className="rounded-xl border border-border bg-muted/35 p-4">
              <Skeleton className="h-4 w-24 rounded-md" />
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <FormFieldSkeleton />
                <FormFieldSkeleton />
              </div>
            </div>
          ) : null}
          <div className="flex items-center justify-between rounded-xl border border-border bg-muted/35 p-4">
            <div className="flex flex-col gap-2">
              <Skeleton className="h-4 w-24 rounded-md" />
              <Skeleton className="h-3 w-56 rounded-md" />
            </div>
            <Skeleton className="h-6 w-12 rounded-full" />
          </div>
          <div className="rounded-xl border border-border bg-muted/35 p-4">
            <Skeleton className="h-4 w-28 rounded-md" />
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {Array.from({ length: 2 }).map((_, index) => (
                <div key={index} className="flex items-center justify-between gap-2">
                  <Skeleton className="h-3 w-24 rounded-md" />
                  <Skeleton className="h-6 w-12 rounded-full" />
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-4 w-28 rounded-md" />
              <Skeleton className="h-8 w-28 rounded-lg" />
            </div>
            <div className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="aspect-square rounded-xl" />
              ))}
            </div>
            <Skeleton className="h-44 rounded-xl" />
          </div>
          <FormFieldSkeleton tall />
          <div className="space-y-4 rounded-xl border border-border bg-muted/35 p-4 md:p-5">
            <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
              <div className="flex flex-col gap-2">
                <Skeleton className="h-4 w-32 rounded-md" />
                <Skeleton className="h-3 w-80 max-w-full rounded-md" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Skeleton className="h-9 w-32 rounded-full" />
                <Skeleton className="h-8 w-36 rounded-full" />
              </div>
            </div>
            <div className="grid gap-4">
              <FormFieldSkeleton />
              <FormFieldSkeleton tall />
              <FormFieldSkeleton />
              <FormFieldSkeleton />
            </div>
            <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
              <div className="rounded-xl border border-border bg-background p-4">
                <Skeleton className="h-3 w-28 rounded-md" />
                <div className="mt-3 flex flex-col gap-2">
                  <Skeleton className="h-5 w-64 max-w-full rounded-md" />
                  <Skeleton className="h-3 w-72 max-w-full rounded-md" />
                  <Skeleton className="h-4 w-full rounded-md" />
                  <Skeleton className="h-4 w-5/6 rounded-md" />
                </div>
              </div>
              <div className="rounded-xl border border-border bg-background p-4">
                <Skeleton className="h-3 w-28 rounded-md" />
                <div className="mt-3 flex flex-col gap-2">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <div key={index} className="flex items-center justify-between rounded-lg border px-3 py-2">
                      <Skeleton className="h-3 w-24 rounded-md" />
                      <Skeleton className="h-3 w-16 rounded-md" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="mt-6 flex gap-4">
            <Skeleton className="h-12 flex-1 rounded-xl" />
            <Skeleton className="h-12 flex-1 rounded-xl" />
          </div>
        </div>
      </div>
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
