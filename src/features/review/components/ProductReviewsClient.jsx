'use client';

import { runTask } from '@/lib/runTask';
import { readApiResult } from '@/lib/readResponse';
import { submitReviewAction } from '@/features/review/review-actions';
import { useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { MessageSquarePlus, Star } from 'lucide-react';
import { toast } from 'sonner';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field, FieldContent, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

export default function ProductReviewsClient({ productId, productName, reviewCount = 0 }) {
  const { data: session, status } = useSession();
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [canReview, setCanReview] = useState(false);
  const [checkingPermission, setCheckingPermission] = useState(false);
  const guestOrder = useRef(null);

  useEffect(() => {
    let ignore = false;

    async function checkPermission() {
      if (!productId) {
        setCanReview(false);
        setCheckingPermission(false);
        return;
      }

      let guestOrdersQuery = '';
      if (status !== 'authenticated') {
        let guestOrders = [];
        try {
          const parsed = JSON.parse(localStorage.getItem('guest_orders') || '[]');
          guestOrders = Array.isArray(parsed) ? parsed : [];
        } catch (e) {
          // ignore localStorage error
        }
        if (guestOrders.length === 0) {
          if (!ignore) {
            setCanReview(false);
            setCheckingPermission(false);
          }
          return;
        }
        guestOrdersQuery = `&guestOrders=${encodeURIComponent(JSON.stringify(guestOrders))}`;
      }

      setCheckingPermission(true);
      await runTask(async () => {
        const url = `/api/reviews/check-permission?productId=${encodeURIComponent(productId)}${guestOrdersQuery}`;

        const response = await fetch(url, { cache: 'no-store' });
        const result = await readApiResult(response);

        if (!ignore) {
          const eligible = result?.success === true && result?.canReview === true;
          setCanReview(eligible);
          
          if (eligible && result?.isGuest) {
            guestOrder.current = { orderId: result.orderId, secureToken: result.secureToken };
          }

          // Auto-popup logic if eligible and not dismissed in this session
          if (eligible) {
            const dismissedKey = `review_prompt_dismissed_${productId}`;
            const isDismissed = sessionStorage.getItem(dismissedKey);
            if (!isDismissed) {
              setModalOpen(true);
            }
          }
        }
      }, () => {
        if (!ignore) {
          setCanReview(false);
        }
      }, () => {
        if (!ignore) {
          setCheckingPermission(false);
        }
      });
    }

    let idleId = null;
    let timer = null;

    if (status === 'loading') {
      return () => {
        ignore = true;
      };
    }

    if ('requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(checkPermission, { timeout: 2500 });
    } else {
      timer = window.setTimeout(checkPermission, 1800);
    }

    return () => {
      ignore = true;
      if (idleId != null && 'cancelIdleCallback' in window) {
        window.cancelIdleCallback(idleId);
      }
      if (timer != null) window.clearTimeout(timer);
    };
  }, [productId, session, status]);

  useEffect(() => {
    if (modalOpen) {
      const originalBodyOverflow = document.body.style.overflow;
      const originalHtmlOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalBodyOverflow;
        document.documentElement.style.overflow = originalHtmlOverflow;
      };
    }
  }, [modalOpen]);

  function handleRemindLater() {
    try {
      sessionStorage.setItem(`review_prompt_dismissed_${productId}`, 'true');
    } catch (e) {
      // ignore
    }
    setModalOpen(false);
  }

  function handleCloseModal(open) {
    if (!open) {
      setModalOpen(false);
    } else {
      setModalOpen(true);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (rating === 0) {
      toast.error('Please select a star rating.');
      return;
    }

    setSubmitting(true);
    return runTask(async () => {
      const payload = {
        productId,
        rating,
        comment,
      };

      const guest = guestOrder.current;
      if (guest?.orderId && guest?.secureToken) {
        payload.orderId = guest.orderId;
        payload.secureToken = guest.secureToken;
      }

      const result = await submitReviewAction(payload);

      if (!result.success) {
        toast.error(result.error || 'Failed to submit review');
        return;
      }

      toast.success(reviewCount > 0 ? 'Your review has been added.' : 'Thanks for being the first to review.');
      
      // Update local storage for guest orders
      try {
        const guestOrders = JSON.parse(localStorage.getItem('guest_orders') || '[]');
        const updated = guestOrders.map(o => {
          if (o.orderId === guestOrder.current?.orderId) {
            return {
              ...o,
              items: (o.items || []).map(item => 
                item.productId === productId ? { ...item, isReviewed: true } : item
              )
            };
          }
          return o;
        });
        localStorage.setItem('guest_orders', JSON.stringify(updated));
      } catch (e) {
        // ignore
      }

      setModalOpen(false);
      setRating(5);
      setHoverRating(0);
      setComment('');
      setCanReview(false);
    }, () => {
      toast.error('An error occurred during submission.');
    }, () => {
      setSubmitting(false);
    });
  }

  // If user cannot review, do not display the button
  if (!canReview || checkingPermission) {
    return null;
  }

  return (
    <>
      <Button
        variant="outline"
        onClick={() => setModalOpen(true)}
      >
        <MessageSquarePlus data-icon="inline-start" />
        Write a review
      </Button>

      <Dialog open={modalOpen} onOpenChange={handleCloseModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-semibold pr-8">Write a review</DialogTitle>
            <DialogDescription>
              Share your thoughts on <span className="font-semibold text-foreground wrap-anywhere">{productName}</span>
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="flex flex-col gap-6 pt-2">
            <FieldGroup>
              <Field>
                <FieldLabel id="review-rating-label">Rating</FieldLabel>
                <div role="group" aria-labelledby="review-rating-label" className="-ml-1.5 flex">
                  {Array.from({ length: 5 }).map((_, index) => {
                    const starValue = index + 1;

                    return (
                      <button aria-label={`Rate ${starValue} out of 5`} aria-pressed={rating === starValue}
                        key={index}
                        type="button"
                        className="cursor-pointer rounded-lg p-1.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/65"
                        onMouseEnter={() => setHoverRating(starValue)}
                        onMouseLeave={() => setHoverRating(0)}
                        onClick={() => setRating(starValue)}
                      >
                        <Star
                          className={cn(
                            'size-8 transition-colors',
                            (hoverRating || rating) >= starValue
                              ? 'fill-rating text-rating'
                              : 'fill-border text-border'
                          )}
                        />
                      </button>
                    );
                  })}
                </div>
              </Field>

              {rating === 0 ? (
                <Alert variant="destructive">
                  <AlertTitle>Select a rating</AlertTitle>
                  <AlertDescription>Please choose at least one star before submitting.</AlertDescription>
                </Alert>
              ) : null}

              <Field>
                <FieldLabel htmlFor="comment">Your comments (optional)</FieldLabel>
                <FieldContent>
                  <Textarea
                    id="comment"
                    placeholder="What did you like or dislike about this product?"
                    className="min-h-24 resize-none"
                    value={comment}
                    onChange={(event) => setComment(event.target.value)}
                  />
                </FieldContent>
              </Field>
            </FieldGroup>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleRemindLater} disabled={submitting}>
                Remind me later
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? <Spinner /> : null}
                {submitting ? 'Submitting…' : 'Submit review'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
