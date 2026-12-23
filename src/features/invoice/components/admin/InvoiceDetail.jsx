import { notFound } from 'next/navigation';

import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import InvoiceViewClient from '@/features/invoice/components/admin/InvoiceViewClient';
import { loadInvoiceById } from '@/features/invoice/invoice-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function InvoiceDetail({ id }) {
  await requireAdmin({ permission: 'viewOrders' });
  const invoice = await loadInvoiceById(id);
  if (!invoice) notFound();

  return <InvoiceViewClient invoice={invoice} />;
}

export function InvoiceDetailSkeleton() {
  return (
    <div className="flex flex-row w-full h-[calc(100vh-5.5rem)] border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm">
      <div className="hidden h-full w-[320px] shrink-0 flex-col overflow-hidden border-r border-gray-200 bg-white lg:flex xl:w-[350px]">
        <div className="flex items-center justify-between border-b border-gray-200 p-3">
          <SkeletonLines className="w-28 text-sm" />
          <div className="flex items-center gap-1.5">
            <Skeleton className="h-6 w-14" />
            <Skeleton className="size-7" />
          </div>
        </div>
        <div className="border-b border-gray-200 p-2.5">
          <Skeleton className="h-8 w-full rounded-lg" />
        </div>
        <div className="flex-1 overflow-hidden">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex items-start gap-2.5 border-b border-gray-100 px-3.5 py-3.5">
              <Skeleton className="mt-1 size-3.5 shrink-0 rounded-[3px]" />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex justify-between gap-2 text-[14.5px]">
                  <SkeletonLines className="w-28" />
                  <SkeletonLines className="w-20" />
                </div>
                <SkeletonLines className="text-[12.5px]" widths={['10rem']} />
                <SkeletonLines className="text-xs" widths={['4rem']} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden bg-zinc-100">
        <div className="flex min-h-[44px] shrink-0 items-center justify-between border-b border-gray-200 bg-white px-3 py-2 sm:px-5">
          <div className="flex items-center gap-2">
            <Skeleton className="size-8 rounded-lg lg:hidden" />
            <SkeletonLines className="w-20 text-sm" />
            <Skeleton className="h-4 w-12" />
          </div>
          <div className="hidden items-center gap-1.5 sm:flex">
            <Skeleton className="h-8 w-16 rounded-lg" />
            <Skeleton className="h-8 w-18 rounded-lg" />
            <Skeleton className="h-8 w-36 rounded-lg" />
            <Skeleton className="hidden h-8 w-24 rounded-lg md:block" />
            <Skeleton className="hidden h-8 w-32 rounded-lg xl:block" />
            <Skeleton className="size-8 rounded-md" />
          </div>
          <div className="flex items-center gap-1.5 sm:hidden">
            <Skeleton className="h-8 w-14 rounded-lg" />
            <Skeleton className="h-8 w-12 rounded-lg" />
            <Skeleton className="size-8 rounded-lg" />
          </div>
        </div>

        <div className="flex flex-1 flex-col items-center overflow-hidden p-2 sm:p-6 md:p-8">
          <div className="min-h-[297mm] w-full max-w-[210mm] shrink-0 border border-gray-400 bg-white p-3.5 shadow-lg sm:p-6">
            <div className="mb-1.5 flex items-center justify-between border-b border-gray-400 pb-1.5">
              <div className="flex items-center gap-3">
                <Skeleton className="h-8 w-20 sm:h-9" />
                <SkeletonLines className="w-40 text-[10.5px] leading-tight" widths={['100%', '30%', '50%']} />
              </div>
              <SkeletonLines className="w-24 text-xl sm:text-2xl" />
            </div>

            <div className="border border-gray-400 text-[10.5px]">
              <div className="grid grid-cols-2 divide-x divide-gray-400 border-b border-gray-400">
                <SkeletonLines className="p-1.5" widths={['10rem', '11rem']} />
                <SkeletonLines className="p-1.5" widths={['9rem']} />
              </div>
              <div className="flex items-center justify-between gap-2 p-2 text-[13px]">
                <SkeletonLines className="w-40" />
                <SkeletonLines className="w-28" />
              </div>
            </div>

            <div className="border-x border-b border-gray-400">
              <SkeletonLines className="border-b border-gray-400 bg-gray-50/70 px-2.5 py-2 text-[10px]" />
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="flex items-center gap-2.5 border-b border-gray-300 px-2.5 py-1.5 last:border-b-0">
                  <Skeleton className="h-3 w-4 shrink-0" />
                  <Skeleton className="size-9 shrink-0 sm:size-10" />
                  <div className="min-w-0 flex-1"><Skeleton className="h-3 w-3/5" /></div>
                  <Skeleton className="h-3 w-10 shrink-0" />
                  <Skeleton className="h-3 w-12 shrink-0" />
                  <Skeleton className="h-3 w-14 shrink-0" />
                </div>
              ))}
            </div>

            <div className="flex flex-col items-start justify-between border-x border-b border-gray-400 text-[10.5px] sm:flex-row">
              <SkeletonLines className="w-full max-w-sm p-2.5" widths={['7rem', '3rem', '90%']} />
              <div className="w-full divide-y divide-gray-200 border-t border-gray-400 sm:w-64 sm:border-l sm:border-t-0">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="flex justify-between p-2">
                    <SkeletonLines className="w-16" />
                    <SkeletonLines className="w-20" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
