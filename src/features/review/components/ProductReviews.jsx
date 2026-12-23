import Image from 'next/image';
import { Star } from 'lucide-react';

import { Skeleton } from '@/components/ui/skeleton';
import ProductReviewsClient from '@/features/review/components/ProductReviewsClient';
import ProductReviewsList from '@/features/review/components/ProductReviewsList';
import { getApprovedReviews } from '@/features/review/review-queries';
import { cn } from '@/lib/utils';

export default async function ProductReviews({ productId, productName }) {
  const reviews = await getApprovedReviews(productId);
  if (reviews.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-6 md:py-8 px-4 text-center">
        <div className="relative mb-3.5 w-36 h-28 sm:w-44 sm:h-32">
          <Image sizes="(min-width: 640px) 176px, 144px"
            src="/undraw_leave-a-review_uj9v.svg"
            alt="No reviews yet"
            fill
            className="object-contain"
          />
        </div>
        <h3 className="text-base font-semibold text-foreground">No reviews yet</h3>
        <p className="mt-1 mb-4 text-sm text-muted-foreground max-w-sm">
          Be the first to review this product and share your experience!
        </p>
        <ProductReviewsClient productId={productId} productName={productName} reviewCount={0} />
      </div>
    );
  }

  const averageRating =
    reviews.length > 0 ? Math.round(reviews.reduce((total, review) => total + review.rating, 0) / reviews.length) : 0;

  return (
    <div className="flex flex-col gap-6 pt-1">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-border/60">
        <div className="flex items-center gap-3">
          <div className="flex text-amber-500">
            {Array.from({ length: 5 }).map((_, index) => (
              <Star key={index} className={cn('size-4', index < averageRating ? 'fill-current' : 'text-muted/30')} />
            ))}
          </div>
          <span className="text-sm font-semibold text-foreground">
            {reviews.length} Verified {reviews.length === 1 ? 'Review' : 'Reviews'}
          </span>
        </div>

        <ProductReviewsClient productId={productId} productName={productName} reviewCount={reviews.length} />
      </div>
      
      <ProductReviewsList reviews={reviews} />
    </div>
  );
}

export function ProductReviewsSkeleton() {
  return (
    <div className="flex flex-col gap-6 pt-1">
      <div className="flex items-center gap-3 border-b border-border/60 pb-4">
        <Skeleton className="h-4 w-20 rounded-md" />
        <Skeleton className="h-4 w-32 rounded-md" />
      </div>
      <div className="grid gap-4">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="rounded-xl border border-border bg-muted/35 p-4">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Skeleton className="size-8 rounded-lg" />
                <Skeleton className="h-4 w-28 rounded-md" />
              </div>
              <Skeleton className="h-3.5 w-20 rounded-md" />
            </div>
            <Skeleton className="h-4 w-4/5 rounded-md" />
          </div>
        ))}
      </div>
    </div>
  );
}
