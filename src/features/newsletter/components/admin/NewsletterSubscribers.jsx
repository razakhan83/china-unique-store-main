import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import NewsletterSubscribersClient from '@/features/newsletter/components/admin/NewsletterSubscribersClient';
import { getNewsletterSubscribers } from '@/features/newsletter/newsletter-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function NewsletterSubscribers() {
  await requireAdmin({ permission: 'viewCustomers' });
  const { subscribers, total } = await getNewsletterSubscribers();

  return <NewsletterSubscribersClient initialSubscribers={subscribers} total={total} />;
}

export function NewsletterSubscribersSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <SkeletonLines className="w-56 text-lg md:text-xl" />
          <SkeletonLines className="mt-1 w-64 text-sm" />
        </div>
        <Skeleton className="h-8 w-32 rounded-lg" />
      </div>
      <div className="divide-y divide-border rounded-xl border border-border bg-card">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="flex items-center justify-between gap-3 px-4 py-2.5">
            <div>
              <SkeletonLines className="w-48 text-sm" />
              <SkeletonLines className="w-20 text-xs" />
            </div>
            <Skeleton className="size-9 shrink-0 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}
