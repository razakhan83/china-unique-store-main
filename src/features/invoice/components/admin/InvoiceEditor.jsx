import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import InvoiceFormClient from '@/features/invoice/components/admin/InvoiceFormClient';
import { getInvoiceForPage } from '@/features/invoice/invoice-queries';
import { requireAdmin } from '@/features/user/user-guards';
import { cn } from '@/lib/utils';

export async function NewInvoice() {
  await requireAdmin({ permission: 'viewOrders' });
  return <InvoiceFormClient isEdit={false} />;
}

export async function EditInvoice({ id }) {
  await requireAdmin({ permission: 'viewOrders' });
  const invoice = await getInvoiceForPage(id);

  return <InvoiceFormClient initialInvoice={invoice} isEdit={true} />;
}

function InvoiceFieldSkeleton({ control = 'h-8 max-md:h-11', className }) {
  return (
    <div className={className}>
      <SkeletonLines className="mb-1 text-[10px]" widths={['5rem']} />
      <Skeleton className={cn('w-full rounded-lg', control)} />
    </div>
  );
}

/** Used by the new and edit pages. A new invoice also has the "linked order" checkbox. */
export function InvoiceFormSkeleton({ edit = false }) {
  return (
    <div className="p-4 max-w-4xl mx-auto admin-page-stack">
      <div className="flex min-h-[80vh] flex-col bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-200 bg-white shrink-0">
          <div className="flex items-center gap-2.5">
            <Skeleton className="size-5" />
            <div>
              <SkeletonLines className="text-sm" widths={['6rem']} />
              <SkeletonLines className="text-[10px]" widths={['4rem']} />
            </div>
          </div>
          <Skeleton className="size-7 rounded-lg" />
        </div>

        <div className="px-5 py-4 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <InvoiceFieldSkeleton control="h-9 max-md:h-11" className="col-span-2 sm:col-span-1" />
            <InvoiceFieldSkeleton control="h-9 max-md:h-11" className="col-span-2 sm:col-span-1" />
          </div>

          <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-zinc-50 border border-zinc-200">
            <InvoiceFieldSkeleton />
            <InvoiceFieldSkeleton />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <InvoiceFieldSkeleton />
            <InvoiceFieldSkeleton />
          </div>

          <div>
            <div className="border border-zinc-200 rounded-xl bg-white">
              <div className="grid grid-cols-[1fr_100px_110px_100px_36px] text-[10px] bg-zinc-50 border-b border-zinc-200 rounded-t-xl">
                <SkeletonLines className="px-4 py-2.5" widths={['5rem']} />
                <SkeletonLines className="px-3 py-2.5" widths={['100%']} />
                <SkeletonLines className="px-3 py-2.5" widths={['100%']} />
                <SkeletonLines className="px-3 py-2.5" widths={['100%']} />
              </div>
              <div className="grid grid-cols-[1fr_100px_110px_100px_36px]">
                <div className="px-4 py-3 flex items-start gap-3 min-w-0">
                  <Skeleton className="size-10 shrink-0 rounded-lg mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <Skeleton className="h-8 w-full rounded max-md:h-11" />
                    <Skeleton className="mt-1.5 h-[46px] w-full rounded-lg max-md:h-[62px]" />
                  </div>
                </div>
                <div className="px-3 pt-3.5"><Skeleton className="h-8 w-full rounded-lg max-md:h-11" /></div>
                <div className="px-3 pt-3.5"><Skeleton className="h-8 w-full rounded-lg max-md:h-11" /></div>
                <div className="px-3 pt-4"><SkeletonLines className="text-sm" widths={['100%']} /></div>
                <div className="pt-3.5 pr-1"><Skeleton className="size-7 rounded-lg" /></div>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <Skeleton className="h-8 w-32 rounded-full" />
              <Skeleton className="h-8.5 w-44 rounded-full" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-zinc-200">
            <div className="space-y-3">
              <InvoiceFieldSkeleton control="h-[66px] max-md:h-[90px]" />
              <InvoiceFieldSkeleton control="h-[50px] max-md:h-[66px]" />
            </div>
            <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <SkeletonLines className="w-16" />
                <SkeletonLines className="w-20" />
              </div>
              <div className="flex items-center justify-between">
                <SkeletonLines className="w-24" />
                <Skeleton className="h-7 w-24 rounded-lg max-md:h-11" />
              </div>
              <SkeletonLines className="w-32" />
              <SkeletonLines className="w-32" />
              <div className="flex items-center justify-between border-t border-zinc-200 pt-2 text-base">
                <SkeletonLines className="w-12" />
                <SkeletonLines className="w-24" />
              </div>
            </div>
          </div>
        </div>

        <div className="shrink-0 border-t border-zinc-200 bg-white px-5 py-3 space-y-3">
          {edit ? null : (
            <div className="flex items-center gap-2.5">
              <Skeleton className="size-4 rounded" />
              <SkeletonLines className="w-52 text-xs" />
            </div>
          )}
          <div className="flex items-center justify-end gap-2">
            <Skeleton className="h-8.5 w-20 rounded-lg" />
            <Skeleton className="h-8 w-28 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}
