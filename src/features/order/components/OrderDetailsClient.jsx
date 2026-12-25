'use client';

import { withKeys } from '@/lib/withKeys';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import { Package } from 'lucide-react';
import CopyButton from '@/features/order/components/CopyButton';
import InvoiceButton from '@/features/invoice/components/InvoiceButtonWrapper';
import NocTrackingModal from '@/features/order/components/NocTrackingModal';
import ReviewModal from '@/features/review/components/ReviewModal';
import { Button } from '@/components/ui/button';
import { getCustomerStatusVariant, normalizeOrderStatus } from '@/features/order/order-status';
import { formatPrice } from '@/features/product/product-pricing';
import { formatSmartTimeAgo, formatFullDateTime } from '@/lib/timeAgo';
import { Badge } from '@/components/ui/badge';

function DetailRow({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right break-words tabular-nums">{children}</dd>
    </div>
  );
}

export default function OrderDetailsClient({ order: currentOrder, invoiceBranding }) {
  const [showTrackingModal, setShowTrackingModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);

  useEffect(() => {
    if (currentOrder?.orderId && currentOrder?.secureToken) {
      try {
        const guestOrders = JSON.parse(localStorage.getItem('guest_orders') || '[]');
        const exists = guestOrders.some(o => o.orderId === currentOrder.orderId);
        if (!exists) {
          const updated = [{
            orderId: currentOrder.orderId,
            secureToken: currentOrder.secureToken,
            items: (currentOrder.items || []).map(i => ({ productId: i.productId, name: i.name })),
            timestamp: Date.now()
          }, ...guestOrders].slice(0, 20);
          localStorage.setItem('guest_orders', JSON.stringify(updated));
        }
      } catch (e) {
        // ignore localStorage error
      }
    }
  }, [currentOrder?.orderId, currentOrder?.secureToken, currentOrder?.items]);

  const rawStatus = currentOrder ? normalizeOrderStatus(currentOrder.status) : '';
  const isDelivered = rawStatus === 'Delivered';
  const isAllReviewed = currentOrder?.items?.length > 0 && currentOrder.items.every(i => i.isReviewed);

  // Auto-open review popup on visit if delivered and not yet reviewed
  useEffect(() => {
    if (isDelivered && !isAllReviewed && currentOrder?.orderId) {
      let isDismissAll = false;
      let isDismissedPermanently = false;
      let isRemindLaterThisSession = false;
      try {
        isDismissAll = localStorage.getItem('feedback_dismiss_all') === 'true';
        isDismissedPermanently = localStorage.getItem(`feedback_dismissed_${currentOrder.orderId}`) === 'true';
        isRemindLaterThisSession = sessionStorage.getItem(`feedback_remind_later_${currentOrder.orderId}`) === 'true';
      } catch (e) {}

      if (!isDismissAll && !isDismissedPermanently && !isRemindLaterThisSession) {
        const timer = setTimeout(() => setShowReviewModal(true), 0);
        return () => clearTimeout(timer);
      }
    }
  }, [isDelivered, isAllReviewed, currentOrder?.orderId]);

  if (!currentOrder) return null;

  const handleReviewAction = (action) => {
    if (action === 'later') {
      try {
        sessionStorage.setItem(`feedback_remind_later_${currentOrder?.orderId}`, 'true');
      } catch (e) {}
    } else if (action === 'dismiss' || action === 'dismiss_all') {
      try {
        localStorage.setItem(`feedback_dismissed_${currentOrder?.orderId}`, 'true');
        if (action === 'dismiss_all') {
          localStorage.setItem('feedback_dismiss_all', 'true');
        }
      } catch (e) {}
    }
  };
  
  // Customer-facing status mapping: Packed -> In Process
  const displayStatus = ['Order Confirmed', 'In Process', 'Packed', 'Confirmed', 'Pending', 'Sourcing'].includes(rawStatus)
    ? 'In Process'
    : rawStatus;

  const customerName = currentOrder.shippingAddress?.fullName || currentOrder.customerName || 'Customer';
  const customerAddress = currentOrder.shippingAddress 
    ? `${currentOrder.shippingAddress.address1 || ''}${currentOrder.shippingAddress.city ? `, ${currentOrder.shippingAddress.city}` : ''}`
    : currentOrder.customerAddress || 'No Address Provided';
  
  const customerPhone = currentOrder.shippingAddress?.phone || currentOrder.customerPhone || '';
  
  const itemsSubtotal = currentOrder.items.reduce((sum, item) => sum + (Number(item.price || 0) * Number(item.quantity || 1)), 0);
  const deliveryCharges = currentOrder.shippingAmount != null ? currentOrder.shippingAmount : Math.max(0, currentOrder.totalAmount - itemsSubtotal);
  const trackingNumber = currentOrder.nocThirdPartyNo || currentOrder.nocParcelNo || currentOrder.trackingNumber;

  return (
    <>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-12 xl:gap-16">
        <div className="min-w-0">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h2 className="type-title break-all">Order #{currentOrder.orderId}</h2>
                <Badge variant={getCustomerStatusVariant(rawStatus)}>{displayStatus}</Badge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Placed on {formatFullDateTime(currentOrder.createdAt)} ({formatSmartTimeAgo(currentOrder.createdAt)})
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <InvoiceButton order={currentOrder} branding={invoiceBranding} />
              <CopyButton text={currentOrder.orderId} />
            </div>
          </div>

          {isDelivered ? (
            <div className="mt-6 flex flex-col gap-4 rounded-xl bg-primary-soft p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="font-semibold">
                  {isAllReviewed ? 'Thank you for your review' : 'How was your experience?'}
                </h3>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {isAllReviewed
                    ? 'Your feedback helps other buyers make informed choices.'
                    : 'Your order is delivered. Share your feedback and rate the products.'}
                </p>
              </div>
              {isAllReviewed ? (
                <Badge variant="success" className="self-start sm:self-center">Reviewed</Badge>
              ) : (
                <Button onClick={() => setShowReviewModal(true)}>Write a review</Button>
              )}
            </div>
          ) : null}

          <section aria-labelledby="order-items" className="mt-8">
            <h3 id="order-items" className="type-title">
              {currentOrder.items.length} {currentOrder.items.length === 1 ? 'item' : 'items'}
            </h3>
            <ul className="mt-3 divide-y divide-border border-y border-border">
              {withKeys(currentOrder.items, (item) => item.productId || item.name).map(({ item, key }) => (
                <li key={key} className="flex items-start gap-3 py-4 sm:gap-4">
                  <div className="relative flex size-18 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                    {item.image ? (
                      <Image src={item.image} alt="" fill className="object-cover" unoptimized />
                    ) : (
                      <Package className="size-5 text-muted-foreground" aria-hidden />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-snug font-semibold break-words">{item.name}</p>
                    <p className="mt-1 text-sm text-muted-foreground tabular-nums">
                      {item.quantity} × {formatPrice(item.price)}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm leading-snug font-bold tabular-nums">
                    {formatPrice(Number(item.price || 0) * Number(item.quantity || 1))}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="divide-y divide-border rounded-xl border border-border bg-card px-5 text-sm">
          <section id="shipment-tracking" aria-labelledby="tracking-title" className="scroll-mt-[calc(6rem+var(--announcement-height))] py-5">
            <h3 id="tracking-title" className="type-title">Shipment tracking</h3>
            {trackingNumber ? (
              <>
                <dl className="mt-3 flex flex-col gap-2">
                  <DetailRow label="Courier">{currentOrder.courierName || 'NOC Express'}</DetailRow>
                  <DetailRow label="Tracking number">
                    <span className="font-semibold break-all">{trackingNumber}</span>
                  </DetailRow>
                  {currentOrder.nocStatus ? (
                    <DetailRow label="Latest update">
                      {currentOrder.nocStatus}
                      {currentOrder.nocStatusTime ? (
                        <span className="block text-xs text-muted-foreground">{formatSmartTimeAgo(currentOrder.nocStatusTime)}</span>
                      ) : null}
                    </DetailRow>
                  ) : null}
                </dl>
                <Button
                  variant={isDelivered && !isAllReviewed ? 'outline' : 'default'}
                  onClick={() => setShowTrackingModal(true)}
                  className="mt-4 w-full"
                >
                  Track package
                </Button>
              </>
            ) : (
              <p className="mt-2 leading-relaxed text-muted-foreground">
                We are preparing your order. Live tracking starts as soon as your parcel is dispatched.
              </p>
            )}
          </section>

          <section aria-labelledby="summary-title" className="py-5">
            <h3 id="summary-title" className="type-title">Summary</h3>
            <dl className="mt-3 flex flex-col gap-2">
              <DetailRow label="Subtotal">{formatPrice(itemsSubtotal)}</DetailRow>
              <DetailRow label="Delivery">{deliveryCharges === 0 ? 'Free' : formatPrice(deliveryCharges)}</DetailRow>
              {currentOrder.discountAmount > 0 ? (
                <DetailRow label="Discount">
                  <span className="text-success">−{formatPrice(currentOrder.discountAmount)}</span>
                </DetailRow>
              ) : null}
              <div className="mt-1 flex items-baseline justify-between gap-4 border-t border-border pt-3">
                <dt className="text-base font-semibold">Total</dt>
                <dd className="text-lg font-bold tabular-nums">{formatPrice(currentOrder.totalAmount)}</dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="shipping-title" className="py-5">
            <h3 id="shipping-title" className="type-title">Delivery details</h3>
            <p className="mt-2 font-semibold">{customerName}</p>
            <p className="mt-0.5 leading-relaxed break-words text-muted-foreground">{customerAddress}</p>
            {customerPhone ? <p className="mt-0.5 text-muted-foreground tabular-nums">{customerPhone}</p> : null}
          </section>

          <section aria-labelledby="payment-title" className="py-5">
            <h3 id="payment-title" className="type-title">Payment</h3>
            <p className="mt-2">{currentOrder.paymentMethodLabel || 'Cash on Delivery'}</p>
            {currentOrder.paymentStatusLabel ? (
              <p className="mt-0.5 text-muted-foreground">{currentOrder.paymentStatusLabel}</p>
            ) : null}
          </section>
        </aside>
      </div>

      <NocTrackingModal
        open={showTrackingModal}
        onOpenChange={setShowTrackingModal}
        trackingNumber={trackingNumber}
        orderId={currentOrder.orderId}
        courierName={currentOrder.courierName || 'NOC Express'}
        nocLabelUrl={currentOrder.nocLabelUrl}
      />

      {isDelivered && (
        <ReviewModal
          isOpen={showReviewModal}
          onOpenChange={setShowReviewModal}
          order={currentOrder}
          onAction={handleReviewAction}
        />
      )}
    </>
  );
}
