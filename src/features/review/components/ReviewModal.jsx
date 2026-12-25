'use client';

import { runTask } from '@/lib/runTask';
import { submitOrderReviewsAction } from '@/features/review/review-actions';
import Image from 'next/image';
import { useState, useEffect, useRef } from 'react';
import { useOnChange } from '@/hooks/useClientState';
import { Star, AlertCircle, ImageIcon } from 'lucide-react';
import { toast } from 'sonner';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FieldContent, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

function buildInitialReviews(order) {
  const initialReviews = {};
  (order?.items || []).forEach((item) => {
    if (item.isReviewed) return;
    initialReviews[item.productId] = {
      productId: item.productId,
      name: item.name,
      image: item.image,
      rating: 5,
      comment: '',
    };
  });
  return initialReviews;
}

export default function ReviewModal({ isOpen, onOpenChange, order, onComplete, onAction }) {
  const [reviews, setReviews] = useState(() => buildInitialReviews(order));
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const actionTaken = useRef(false);

  // Start over when a different order is shown
  useOnChange(order, (nextOrder) => {
    if (nextOrder?.items) setReviews(buildInitialReviews(nextOrder));
  });

  // Lock background scroll while the modal is open
  useEffect(() => {
    if (isOpen) {
      actionTaken.current = false;
      const originalBodyOverflow = document.body.style.overflow;
      const originalHtmlOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalBodyOverflow;
        document.documentElement.style.overflow = originalHtmlOverflow;
      };
    }
  }, [isOpen]);

  const handleOpenChange = (open) => {
    if (!open && !actionTaken.current) {
      onAction?.('dismiss');
    }
    onOpenChange(open);
  };

  const handleRatingChange = (productId, rating) => {
    setReviews(prev => ({
      ...prev,
      [productId]: { ...prev[productId], rating }
    }));
  };

  const handleCommentChange = (productId, comment) => {
    setReviews(prev => ({
      ...prev,
      [productId]: { ...prev[productId], comment }
    }));
  };

  const handleSubmit = async () => {
    const reviewsToSubmit = Object.values(reviews);
    if (reviewsToSubmit.length === 0) return;

    setSubmitting(true);
    setErrors({});

    await runTask(async () => {
      const data = await submitOrderReviewsAction({
        orderId: order._id,
        secureToken: order.secureToken,
        reviews: reviewsToSubmit
      });

      if (data.success) {
        toast.success('Thank you for your feedback!');
        actionTaken.current = true;
        onAction?.('submit');
        onComplete?.();
        onOpenChange(false);
      } else {
        if (data.errors) {
          const newErrors = {};
          data.errors.forEach(err => {
            newErrors[err.productId] = err.error;
          });
          setErrors(newErrors);
          toast.error('Some products could not be reviewed.');
        } else {
          toast.error(data.error || 'Failed to submit reviews');
        }
      }
    }, (error) => {
      toast.error('An error occurred during submission');
    }, () => {
      setSubmitting(false);
    });
  };

  if (!order) return null;

  const itemsToReview = Object.values(reviews);

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[90dvh] max-w-xl flex-col gap-0 overflow-hidden p-0 sm:max-h-[85dvh]">
        <DialogHeader className="shrink-0 gap-1 border-b border-border p-4 pr-14 sm:px-6">
          <DialogTitle className="font-heading text-lg font-semibold">Rate your experience</DialogTitle>
          <DialogDescription className="wrap-anywhere">
            Order #{order.orderId} · {itemsToReview.length} {itemsToReview.length === 1 ? 'item' : 'items'} to review
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 touch-pan-y divide-y divide-border overflow-y-auto overscroll-contain px-4 sm:px-6">
          {itemsToReview.map((item) => (
            <div key={item.productId} className="flex flex-col gap-4 py-5">
              <div className="flex gap-4">
                <div className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                  {item.image ? (
                    <Image src={item.image} alt={item.name} fill sizes="64px" className="object-cover" unoptimized />
                  ) : (
                    <ImageIcon className="size-6 text-field-strong" aria-hidden="true" />
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <h3 className="line-clamp-2 text-sm font-semibold text-foreground wrap-anywhere">{item.name}</h3>
                  
                  <div role="group" aria-label={`Rating for ${item.name}`} className="-ml-2 flex items-center">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button aria-label={`Rate ${star} out of 5`} aria-pressed={item.rating === star}
                        key={star}
                        type="button"
                        onClick={() => handleRatingChange(item.productId, star)}
                        disabled={!!errors[item.productId]}
                        className={cn(
                          "cursor-pointer rounded-lg p-2 outline-none transition-[color,scale] focus-visible:ring-3 focus-visible:ring-ring/65 disabled:opacity-50",
                          item.rating >= star ? "text-rating" : "text-border"
                        )}
                      >
                        <Star className="size-7 fill-current" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {errors[item.productId] ? (
                <Alert variant="destructive">
                  <AlertCircle />
                  <AlertTitle>Review unavailable</AlertTitle>
                  <AlertDescription>{errors[item.productId]}</AlertDescription>
                </Alert>
              ) : (
                <FieldGroup>
                  <Field>
                    <FieldLabel htmlFor={`review-${item.productId}`}>Comments (optional)</FieldLabel>
                    <FieldContent>
                      <Textarea
                        id={`review-${item.productId}`}
                        placeholder="Share your thoughts about this product…"
                        className="min-h-20 resize-none"
                        value={item.comment}
                        onChange={(e) => handleCommentChange(item.productId, e.target.value)}
                      />
                    </FieldContent>
                  </Field>
                </FieldGroup>
              )}
            </div>
          ))}
        </div>

        <DialogFooter className="m-0 shrink-0 pb-[calc(env(safe-area-inset-bottom)+1rem)] sm:px-6">
          <Button
            variant="ghost"
            className="text-muted-foreground sm:mr-auto"
            onClick={() => {
              actionTaken.current = true;
              onAction?.('dismiss_all');
              onOpenChange(false);
            }}
            title="Don't ask for reviews on any order again"
          >
            Don&apos;t ask again
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              actionTaken.current = true;
              onAction?.('later');
              onOpenChange(false);
            }}
            disabled={submitting}
          >
            Maybe later
          </Button>
          <Button onClick={handleSubmit} disabled={submitting || itemsToReview.length === 0}>
            {submitting ? <Spinner /> : null}
            {submitting ? 'Submitting…' : 'Submit reviews'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
