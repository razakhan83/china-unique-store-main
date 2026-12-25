'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useLocalStorage, useMounted } from '@/hooks/useClientState';
import { Camera, Package, Star, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { toast } from 'sonner';

import { uploadImageDataUrl } from '@/lib/cloudinaryUpload';
import { mapImages } from '@/lib/mapImages';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

import NocTrackingModal from '@/features/order/components/NocTrackingModal';
import { getCustomerStatusVariant, normalizeOrderStatus } from '@/features/order/order-status';
import { formatPrice } from '@/features/product/product-pricing';
import { cn } from '@/lib/utils';
import CopyButton from '@/features/order/components/CopyButton';
import InvoiceButton from '@/features/invoice/components/InvoiceButtonWrapper';
import { submitReviewAction } from '@/features/review/review-actions';

const PROGRESS_STEPS = ['Order Confirmed', 'In Process', 'Shipped', 'Delivered'];
const TAB = 'h-11 flex-1 px-4 font-semibold sm:flex-none aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary';

function formatOrderDate(date, options) {
  return new Date(date).toLocaleDateString('en-US', { timeZone: 'Asia/Karachi', month: 'short', day: 'numeric', ...options });
}

function getDeliveryEstimate(createdAt) {
  const placed = new Date(createdAt).getTime();
  const day = 24 * 60 * 60 * 1000;
  return `${formatOrderDate(placed + 3 * day)} – ${formatOrderDate(placed + 5 * day)}`;
}

function ProgressTracker({ status }) {
  const norm = normalizeOrderStatus(status);
  let currentIndex = 0; // 'Order Confirmed'
  if (norm === 'Shipped' || norm === 'Out For Delivery') currentIndex = 2;
  else if (norm === 'In Process' || norm === 'Packed') currentIndex = 1;

  return (
    <ol aria-label="Order progress" className="grid grid-cols-4 gap-1.5 sm:gap-2">
      {PROGRESS_STEPS.map((step, index) => {
        const isCompleted = index < currentIndex;
        const isActive = index === currentIndex;

        return (
          <li key={step} aria-current={isActive ? 'step' : undefined} className="flex min-w-0 flex-col gap-2">
            <span aria-hidden className={cn('h-1.5 rounded-full', isCompleted || isActive ? 'bg-primary' : 'bg-border')} />
            <span className={cn('text-xs leading-tight', isActive ? 'font-semibold text-primary' : isCompleted ? 'text-foreground' : 'text-muted-foreground')}>
              {step}
              {isCompleted ? <span className="sr-only"> (done)</span> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export default function OrdersClient({ initialOrders, invoiceBranding }) {
  const orders = initialOrders || [];
  const activeOrders = orders.filter(o => ['Order Confirmed', 'In Process', 'Packed', 'Shipped', 'Out For Delivery'].includes(normalizeOrderStatus(o.status)));
  const deliveredOrders = orders.filter(o => ['Delivered', 'Returned'].includes(normalizeOrderStatus(o.status)));

  const [activeTab, setActiveTab] = useState(() => (activeOrders.length > 0 ? 'not_shipped' : 'delivered'));
  const [timeFilter, setTimeFilter] = useState('past_3_months');
  const mounted = useMounted();
  const [feedbackOrder, setFeedbackOrder] = useState(null);
  const [trackingOrder, setTrackingOrder] = useState(null);
  const [storedReviewedOrders, setStoredReviewedOrders] = useLocalStorage('reviewedOrders');
  const reviewedOrders = useMemo(() => {
    try {
      const parsed = JSON.parse(storedReviewedOrders || '[]');
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
      return new Set();
    }
  }, [storedReviewedOrders]);

  const handleFeedbackSuccess = (orderId) => {
    setStoredReviewedOrders(JSON.stringify([...reviewedOrders, orderId]));
  };

  // Auto-popup logic for delivered orders on visit
  useEffect(() => {
    if (mounted && deliveredOrders.length > 0) {
      try {
        const isDismissAll = localStorage.getItem('feedback_dismiss_all') === 'true';
        if (isDismissAll) return;
      } catch (e) {}

      const unreviewedDeliveredOrder = deliveredOrders.find(order => {
        const isOrderAllReviewed = order.items?.length > 0 && order.items.every(i => i.isReviewed);
        let isRemindLaterThisSession = false;
        let isDismissedPermanently = false;
        try {
          isRemindLaterThisSession = sessionStorage.getItem(`feedback_remind_later_${order.orderId}`) === 'true';
          isDismissedPermanently = localStorage.getItem(`feedback_dismissed_${order.orderId}`) === 'true';
        } catch (e) {}
        
        return !isOrderAllReviewed && !isRemindLaterThisSession && !isDismissedPermanently && !reviewedOrders.has(order._id);
      });

      if (unreviewedDeliveredOrder && !feedbackOrder && !trackingOrder) {
        const timer = setTimeout(() => setFeedbackOrder(unreviewedDeliveredOrder), 0);
        return () => clearTimeout(timer);
      }
    }
  }, [mounted, deliveredOrders, feedbackOrder, trackingOrder, reviewedOrders]);
  
  const now = new Date();
  const currentYear = now.getFullYear();
  const prevYear = currentYear - 1;

  const filteredDeliveredOrders = deliveredOrders.filter(order => {
    if (timeFilter === 'all') return true;
    const orderDate = new Date(order.createdAt || order.updatedAt || now);
    if (timeFilter === 'past_30_days') {
      return (now.getTime() - orderDate.getTime()) <= 30 * 24 * 60 * 60 * 1000;
    }
    if (timeFilter === 'past_3_months') {
      return (now.getTime() - orderDate.getTime()) <= 90 * 24 * 60 * 60 * 1000;
    }
    if (timeFilter === String(currentYear)) {
      return orderDate.getFullYear() === currentYear;
    }
    if (timeFilter === String(prevYear)) {
      return orderDate.getFullYear() === prevYear;
    }
    if (timeFilter === 'older') {
      return orderDate.getFullYear() < prevYear;
    }
    return true;
  });

  let displayOrders = activeTab === 'not_shipped' ? activeOrders : filteredDeliveredOrders;

  return (
    <>
      <h1 className="type-page">My orders</h1>

      <div className="mt-5 grid gap-10 md:mt-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start lg:gap-12 xl:gap-16">
        <div className="min-w-0">
          <ToggleGroup
            aria-label="Which orders to show"
            variant="outline"
            spacing={2}
            value={[activeTab]}
            onValueChange={([tab]) => tab && setActiveTab(tab)}
            className="w-full sm:w-fit"
          >
            <ToggleGroupItem value="not_shipped" className={TAB}>In progress</ToggleGroupItem>
            <ToggleGroupItem value="delivered" className={TAB}>Delivered</ToggleGroupItem>
          </ToggleGroup>

          <div className="mt-3 flex min-h-11 items-center justify-between gap-3">
            <p className="min-w-0 text-sm text-muted-foreground">
              {activeTab === 'not_shipped'
                ? `${activeOrders.length} active ${activeOrders.length === 1 ? 'order' : 'orders'}`
                : `${filteredDeliveredOrders.length} delivered ${filteredDeliveredOrders.length === 1 ? 'order' : 'orders'}`}
            </p>

            {activeTab === 'delivered' && (
              <Select value={timeFilter} onValueChange={setTimeFilter}>
                <SelectTrigger aria-label="Order period" className="w-auto min-w-40 shrink-0">
                  <SelectValue placeholder="Time filter" />
                </SelectTrigger>
                <SelectContent align="end">
                  <SelectItem value="past_30_days">Last 30 days</SelectItem>
                  <SelectItem value="past_3_months">Past 3 months</SelectItem>
                  <SelectItem value={String(currentYear)}>{currentYear}</SelectItem>
                  <SelectItem value={String(prevYear)}>{prevYear}</SelectItem>
                  <SelectItem value="older">Older</SelectItem>
                  <SelectItem value="all">All time</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="mt-3 flex flex-col gap-4">
            {displayOrders.length > 0 ? displayOrders.map(order => {
              const norm = normalizeOrderStatus(order.status);
              const isDelivered = norm === 'Delivered';
              const isReturned = norm === 'Returned';
              const itemCount = order.items.reduce((acc, item) => acc + item.quantity, 0);
              const isReviewed = (order.items?.length > 0 && order.items.every(i => i.isReviewed)) || reviewedOrders.has(order._id);
              const hasTracking = Boolean(order.nocThirdPartyNo || order.nocParcelNo || order.trackingNumber);

              let headline = `Estimated delivery ${mounted ? getDeliveryEstimate(order.createdAt) : ''}`;
              if (isDelivered) headline = `Delivered ${mounted ? formatOrderDate(order.updatedAt, { year: 'numeric' }) : ''}`;
              else if (isReturned) headline = 'Order returned';

              return (
                <article key={order._id} aria-labelledby={`order-${order._id}`} className="rounded-xl border border-border bg-card p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h2 id={`order-${order._id}`} className="type-title min-w-0">{headline}</h2>
                    <Badge variant={getCustomerStatusVariant(order.status)} className="shrink-0">{norm}</Badge>
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <span className="break-all">Order #{order.orderId}</span>
                      <CopyButton text={order.orderId} className="-my-1" />
                    </span>
                    <span>Placed {mounted ? formatOrderDate(order.createdAt, { year: 'numeric' }) : ''}</span>
                    <span>{itemCount} {itemCount === 1 ? 'item' : 'items'}</span>
                    <span className="font-bold text-foreground tabular-nums">{formatPrice(order.totalAmount)}</span>
                  </div>

                  {!isDelivered && !isReturned ? (
                    <div className="mt-4">
                      <ProgressTracker status={order.status} />
                    </div>
                  ) : null}

                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    {isDelivered && !isReviewed ? (
                      <Button variant="soft" onClick={() => setFeedbackOrder(order)}>Give feedback</Button>
                    ) : null}
                    {!isDelivered && hasTracking ? (
                      <Button variant="soft" onClick={() => setTrackingOrder(order)}>Track package</Button>
                    ) : null}
                    <Button render={<Link href={`/orders/${order._id}`} />} nativeButton={false} variant="outline">
                      View order details
                    </Button>
                    <InvoiceButton order={order} branding={invoiceBranding} />
                    {isDelivered && isReviewed ? (
                      <Badge variant="success">Reviewed</Badge>
                    ) : null}
                  </div>
                  {!isDelivered && !isReturned && !hasTracking ? (
                    <p className="mt-3 text-sm text-muted-foreground">Tracking starts after dispatch.</p>
                  ) : null}
                </article>
              );
            }) : (
              <Empty className="border-0 py-12">
                <EmptyHeader>
                  <EmptyTitle><span className="type-title">No orders here</span></EmptyTitle>
                  <EmptyDescription>
                    {activeTab === 'not_shipped'
                      ? 'You have no orders in progress. Check Delivered for past orders.'
                      : 'No orders were delivered in this period. Try a longer one from the menu above.'}
                  </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Button render={<Link href="/products" />} nativeButton={false}>
                    Start shopping
                  </Button>
                </EmptyContent>
              </Empty>
            )}
          </div>
        </div>

        <aside className="border-t border-border pt-6 lg:sticky lg:top-[calc(6rem+var(--announcement-height))] lg:border-t-0 lg:pt-0">
          <h2 className="type-title">Need help with an order?</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            If you have any questions about delivery, tracking, or refunds, our customer support team is available on WhatsApp and email.
          </p>
          <Button render={<Link href="/contact-us" />} nativeButton={false} variant="outline" className="mt-4">
            Contact support
          </Button>
        </aside>
      </div>

      {/* NOC Tracking Modal */}
      <NocTrackingModal
        open={!!trackingOrder}
        onOpenChange={(open) => !open && setTrackingOrder(null)}
        trackingNumber={trackingOrder?.nocThirdPartyNo || trackingOrder?.nocParcelNo || trackingOrder?.trackingNumber}
        orderId={trackingOrder?.orderId}
        courierName={trackingOrder?.courierName || 'NOC Express'}
        nocLabelUrl={trackingOrder?.nocLabelUrl}
      />
      
      {/* Feedback Modal */}
      {feedbackOrder && (
        <FeedbackModal 
          order={feedbackOrder} 
          onRemindLater={() => {
            try {
              sessionStorage.setItem(`feedback_remind_later_${feedbackOrder.orderId}`, 'true');
            } catch (e) {}
            setFeedbackOrder(null);
          }}
          onDismissPermanently={() => {
            try {
              localStorage.setItem('feedback_dismiss_all', 'true');
              deliveredOrders.forEach(o => {
                if (o.orderId) {
                  localStorage.setItem(`feedback_dismissed_${o.orderId}`, 'true');
                }
              });
            } catch (e) {}
            setFeedbackOrder(null);
          }}
          onClose={() => {
            try {
              localStorage.setItem(`feedback_dismissed_${feedbackOrder.orderId}`, 'true');
            } catch (e) {}
            setFeedbackOrder(null);
          }}
          onSuccess={handleFeedbackSuccess}
        />
      )}
    </>
  );
}

// ------------------------------------------------------------------
// Custom Feedback Modal Component (Per-Product Reviews)
// ------------------------------------------------------------------
async function uploadReviewImage(image) {
  if (image.url?.startsWith('http')) return image.url;
  const dataUrl = image.file ? await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(image.file);
  }) : image.preview;
  const uploaded = await uploadImageDataUrl(dataUrl, 'china_unique_items_reviews');
  if (!uploaded?.url) throw new Error('Failed to upload review image');
  return uploaded.url;
}

async function submitReviews(reviews, order) {
  // Submissions update the same order. Only the image uploads are independent.
  for (const review of Object.values(reviews)) {
    if (!review.rating) continue;
    const images = await mapImages(review.images, uploadReviewImage);
    const data = await submitReviewAction({
      productId: review.productId,
      rating: review.rating,
      comment: review.text,
      images,
      orderId: order.orderId || order._id,
      secureToken: order.secureToken,
    });
    if (!data?.success) throw new Error(data?.error || 'Failed to submit review');
  }
}

const FeedbackModal = ({ order, onRemindLater, onDismissPermanently, onClose, onSuccess }) => {
  const getItemKey = (item, idx) => item._id ? item._id : `${item.productId}-${idx}`;

  // Initialize state for each product in the order
  const [reviews, setReviews] = useState(() => {
    return Object.fromEntries(order.items.map((item, idx) => [
      getItemKey(item, idx), { rating: 0, hoverRating: 0, text: '', images: [], productId: item.productId },
    ]));
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const updateReview = (itemKey, field, value) => {
    setReviews(prev => ({
      ...prev,
      [itemKey]: {
        ...prev[itemKey],
        [field]: value
      }
    }));
  };

  const previews = useRef(new Set());
  useEffect(() => {
    const urls = previews.current;
    return () => {
      urls.forEach(url => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const handleImageChange = (itemKey, e) => {
    if (e.target.files) {
      const currentImages = reviews[itemKey].images;
      const selected = Array.from(e.target.files).slice(0, 2 - currentImages.length);
      const newImages = selected.map(file => {
        const preview = URL.createObjectURL(file);
        previews.current.add(preview);
        return { file, preview };
      });
      e.target.value = '';
      updateReview(itemKey, 'images', [...currentImages, ...newImages].slice(0, 2));
    }
  };

  const removeImage = (itemKey, idx) => {
    const currentImages = reviews[itemKey].images;
    const url = currentImages[idx]?.preview;
    if (previews.current.delete(url)) URL.revokeObjectURL(url);
    updateReview(itemKey, 'images', currentImages.filter((_, i) => i !== idx));
  };

  const hasAnyRating = Object.values(reviews).some(r => r.rating > 0);

  const handleSubmit = async () => {
    if (!hasAnyRating) return;
    setIsSubmitting(true);
    
    try {
      await submitReviews(reviews, order);
      
      setSubmitted(true);
      if (onSuccess) {
        onSuccess(order._id);
      }
      toast.success('Thank you. Your review was sent.');
      setTimeout(() => {
        if (onClose) onClose();
        else onDismissPermanently();
      }, 2000);
    } catch (error) {
      toast.error(error.message || 'Unable to send your review. Check your connection and try again.');
    }
    setIsSubmitting(false);
  };

  // Escape means "not now". The close button means "not for this order".
  const handleOpenChange = (open, details) => {
    if (open || isSubmitting) return;
    if (details?.reason === 'escape-key' && !submitted) onRemindLater();
    else onClose();
  };

  if (submitted) {
    return (
      <Dialog open onOpenChange={handleOpenChange}>
        <DialogContent showCloseButton={false} className="bg-card p-8 text-center sm:max-w-sm">
          <DialogTitle><span className="type-section">Thank you</span></DialogTitle>
          <DialogDescription>Your feedback will help other shoppers make better choices.</DialogDescription>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open onOpenChange={handleOpenChange} disablePointerDismissal>
      <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden rounded-2xl bg-card p-0 sm:max-w-xl">
        <DialogHeader className="gap-1 border-b border-border p-4 pr-14 sm:p-5 sm:pr-14">
          <DialogTitle><span className="type-title">Review your items</span></DialogTitle>
          <DialogDescription>
            Order #{order.orderId} · {order.items.length} {order.items.length === 1 ? 'item' : 'items'}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 touch-pan-y divide-y divide-border overflow-y-auto overscroll-contain px-4 sm:px-5">
          {order.items.map((item, index) => {
            const itemKey = getItemKey(item, index);
            const itemReview = reviews[itemKey];

            return (
              <div key={itemKey} className="py-5">
                <div className="flex items-center gap-3">
                  <div className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                    {item.image ? (
                      <Image src={item.image} alt="" fill className="object-cover" unoptimized />
                    ) : (
                      <Package className="size-5 text-muted-foreground" aria-hidden />
                    )}
                  </div>
                  <h3 className="line-clamp-2 min-w-0 text-sm font-semibold">{item.name}</h3>
                </div>

                <div role="group" aria-label={`Rating for ${item.name}`} className="mt-2 -ml-1.5 flex">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      aria-label={`Rate ${star} out of 5`}
                      aria-pressed={itemReview.rating === star}
                      onClick={() => updateReview(itemKey, 'rating', star)}
                      onMouseEnter={() => updateReview(itemKey, 'hoverRating', star)}
                      onMouseLeave={() => updateReview(itemKey, 'hoverRating', 0)}
                      className="flex size-11 items-center justify-center rounded-lg"
                    >
                      <Star
                        className={cn(
                          'size-8',
                          (itemReview.hoverRating || itemReview.rating) >= star ? 'fill-rating text-rating' : 'fill-transparent text-field'
                        )}
                        strokeWidth={1.5}
                        aria-hidden
                      />
                    </button>
                  ))}
                </div>

                {/* Text and photos open once the product is rated */}
                {itemReview.rating > 0 && (
                  <div className="mt-3 flex flex-col gap-4">
                    <Textarea
                      aria-label={`Review of ${item.name}`}
                      value={itemReview.text}
                      onChange={(e) => updateReview(itemKey, 'text', e.target.value)}
                      placeholder="What did you like or dislike?"
                      className="resize-none"
                    />

                    <div>
                      <div className="mb-2 flex items-center justify-between text-sm">
                        <span className="font-medium">Add photos (optional)</span>
                        <span className="text-muted-foreground tabular-nums">{itemReview.images.length} / 2</span>
                      </div>
                      <div className="flex gap-3">
                        {itemReview.images.map((img, idx) => (
                          <div key={img.preview} className="relative size-20 overflow-hidden rounded-lg border border-border">
                            <Image sizes="80px" src={img.preview} alt={`Photo ${idx + 1}`} fill className="object-cover" />
                            <button
                              type="button"
                              aria-label={`Remove photo ${idx + 1}`}
                              onClick={() => removeImage(itemKey, idx)}
                              className="absolute inset-0 flex items-start justify-end p-1"
                            >
                              <X className="size-5 rounded-full bg-foreground p-0.5 text-background" aria-hidden />
                            </button>
                          </div>
                        ))}

                        {itemReview.images.length < 2 && (
                          <label className="flex size-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-field text-muted-foreground focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring hover:bg-muted">
                            <Camera className="size-5" aria-hidden />
                            <span className="text-xs font-semibold">Upload</span>
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              className="sr-only"
                              onChange={(e) => handleImageChange(itemKey, e)}
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="border-t border-border p-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] sm:px-5">
          <div className="flex gap-2">
            <Button variant="outline" onClick={onRemindLater} disabled={isSubmitting} className="flex-1">
              Remind me later
            </Button>
            <Button onClick={handleSubmit} disabled={!hasAnyRating} loading={isSubmitting} className="flex-1">
              {isSubmitting ? 'Sending…' : 'Submit review'}
            </Button>
          </div>
          <Button
            variant="ghost"
            onClick={onDismissPermanently}
            disabled={isSubmitting}
            title="Don't ask for reviews on any order again"
            className="mt-1 w-full text-muted-foreground"
          >
            Don&apos;t ask again
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
