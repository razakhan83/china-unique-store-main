import Link from 'next/link';
import { ArrowRight, Star } from 'lucide-react';

import { Skeleton } from '@/components/ui/skeleton';
import { getDashboardOverview } from '@/features/dashboard/dashboard-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function DashboardRecentReviews() {
  await requireAdmin();
  const { recentReviews } = await getDashboardOverview();

  return (
    <>
      {recentReviews?.length > 0 ? (
        <div className="flex flex-col divide-y divide-border/60">
          {recentReviews.map((review) => (
            <div key={review._id} className="flex flex-col justify-center py-3 gap-1">
              <div className="flex items-center justify-between min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <p className="text-[13px] font-medium text-foreground truncate">{review.userName}</p>
                  <span className="text-[10px] text-muted-foreground truncate hidden sm:inline-block">on {review.productName}</span>
                </div>
                <div className="flex items-center gap-0.5 shrink-0 text-yellow-500">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className={`size-3 ${i < review.rating ? 'fill-current' : 'fill-transparent text-muted-foreground/30'}`} />
                  ))}
                </div>
              </div>
              {review.comment && (
                <p className="text-[12px] text-muted-foreground line-clamp-2 mt-1">{review.comment}</p>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="py-4 text-center text-[12px] text-muted-foreground">
          No recent reviews found.
        </div>
      )}
      {recentReviews?.length > 0 && (
        <Link href="/admin/reviews" className="mt-3 flex items-center justify-center gap-1.5 rounded-md border border-border/60 bg-muted/20 px-3 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
          View All Reviews
          <ArrowRight className="size-3" />
        </Link>
      )}
    </>
  );
}

export function DashboardRecentReviewsSkeleton() {
  return (
    <>
      <div className="flex flex-col divide-y divide-border/60">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="flex flex-col justify-center py-3 gap-1">
            <div className="flex items-center justify-between min-w-0 mb-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <Skeleton className="h-4 w-24 rounded-md" />
                <Skeleton className="h-3 w-32 rounded-md hidden sm:block" />
              </div>
              <Skeleton className="h-3 w-16 rounded-md shrink-0" />
            </div>
            <Skeleton className="h-3 w-full rounded-md mt-1" />
            <Skeleton className="h-3 w-4/5 rounded-md mt-1" />
          </div>
        ))}
      </div>
      <Skeleton className="mt-3 h-9 w-full rounded-md" />
    </>
  );
}
