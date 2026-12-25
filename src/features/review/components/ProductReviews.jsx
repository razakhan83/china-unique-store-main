import { Star } from 'lucide-react';

import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import ProductReviewsClient from '@/features/review/components/ProductReviewsClient';
import ProductReviewsList from '@/features/review/components/ProductReviewsList';
import { getApprovedReviews } from '@/features/review/review-queries';
import { cn } from '@/lib/utils';

export default async function ProductReviews({ productId, productName }) {
  const reviews = await getApprovedReviews(productId);
  if (reviews.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="text-base leading-relaxed text-muted-foreground">
          No reviews yet. You can review this product once your order has been delivered.
        </p>
        <ProductReviewsClient productId={productId} productName={productName} reviewCount={0} />
      </div>
    );
  }

  const averageRating = reviews.reduce((total, review) => total + review.rating, 0) / reviews.length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-xl font-bold leading-none text-foreground tabular-nums" aria-hidden="true">{averageRating.toFixed(1)}</span>
          <div className="flex text-rating" role="img" aria-label={`Rated ${averageRating.toFixed(1)} out of 5`}>
            {Array.from({ length: 5 }).map((_, index) => (
              <Star key={index} className={cn('size-4 fill-current', index >= Math.round(averageRating) && 'text-border')} />
            ))}
          </div>
          <span className="text-sm text-muted-foreground">
            {reviews.length} verified {reviews.length === 1 ? 'review' : 'reviews'}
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
    <div className="flex flex-col gap-4">
      <SkeletonLines className="text-xl leading-none" widths={['14rem']} />
      <div className="divide-y divide-border">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="flex gap-3 py-4 first:pt-0">
            <Skeleton className="size-9 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1">
              <SkeletonLines className="text-sm" widths={['8rem']} />
              <SkeletonLines className="text-xs" widths={['5rem']} />
              <SkeletonLines className="mt-2 text-sm leading-relaxed" widths={['80%']} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
