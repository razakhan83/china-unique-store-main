'use client';

import { useState } from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

function ReviewCard({ name, body, rating, date }) {
  // Whole characters, so a name that starts with an emoji or an accent keeps it.
  const initial = (Array.from((name || '').trim())[0] || 'U').toUpperCase();

  return (
    <li className="flex gap-3 py-4 first:pt-0">
      <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary">
        {initial}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <span className="min-w-0 text-sm font-semibold text-foreground wrap-anywhere">{name}</span>
          <span className="flex h-5 shrink-0 items-center text-rating" role="img" aria-label={`Rated ${rating} out of 5`}>
            {Array.from({ length: 5 }).map((_, index) => (
              <Star key={index} className={cn('size-3.5 fill-current', index >= rating && 'text-border')} />
            ))}
          </span>
        </div>
        {date ? (
          <p className="text-xs text-muted-foreground tabular-nums">
            {new Date(date).toLocaleDateString('en-PK', { timeZone: 'Asia/Karachi' })}
          </p>
        ) : null}
        {body ? <p className="mt-2 text-sm leading-relaxed text-foreground wrap-anywhere">{body}</p> : null}
      </div>
    </li>
  );
}

export default function ProductReviewsList({ reviews }) {
  const [visibleCount, setVisibleCount] = useState(3);

  if (!reviews || reviews.length === 0) return null;

  const displayedReviews = reviews.slice(0, visibleCount);
  const hasMore = reviews.length > visibleCount;

  return (
    <div className="flex flex-col items-start gap-2">
      <ul className="w-full divide-y divide-border">
        {displayedReviews.map((review) => (
          <ReviewCard
            key={review._id}
            name={review.userName}
            body={review.comment}
            rating={review.rating}
            date={review.createdAt}
          />
        ))}
      </ul>

      {hasMore && (
        <Button variant="outline" onClick={() => setVisibleCount((prev) => prev + 5)}>
          Show more reviews ({reviews.length - visibleCount} left)
        </Button>
      )}
    </div>
  );
}
