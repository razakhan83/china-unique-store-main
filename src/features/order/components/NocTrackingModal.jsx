'use client';

import { withKeys } from '@/lib/withKeys';
import { runTask } from '@/lib/runTask';
import { useState, useEffect, useCallback } from 'react';
import { useOnChange } from '@/hooks/useClientState';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { SkeletonLines } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import CopyButton from '@/features/order/components/CopyButton';
import { RotateCw } from 'lucide-react';
import { formatSmartTimeAgo, formatFullDateTime } from '@/lib/timeAgo';
import { mapCourierEventForCustomer } from '@/features/order/order-status';
import { cn } from '@/lib/utils';

function formatEventDateTime(rawDate) {
  if (!rawDate) return '';
  return formatFullDateTime(rawDate);
}

function cleanRemarks(remarks) {
  if (!remarks) return null;
  const cleaned = String(remarks).trim();
  if (
    cleaned === '' ||
    cleaned === '---' ||
    cleaned === '------' ||
    cleaned.toLowerCase() === 'null' ||
    cleaned.toLowerCase() === 'undefined' ||
    cleaned.toLowerCase() === 'n/a' ||
    cleaned.toLowerCase() === 'booking' ||
    cleaned.toLowerCase() === 'booked'
  ) {
    return null;
  }
  return cleaned;
}

export default function NocTrackingModal({
  open,
  onOpenChange,
  trackingNumber,
  orderId,
  courierName,
  nocLabelUrl,
  isAdmin = false,
  initialMode = 'admin',
}) {
  const openMode = isAdmin ? initialMode : 'customer';
  const requestKey = open && (trackingNumber || orderId) ? `${trackingNumber || ''}|${orderId || ''}` : null;
  const [loading, setLoading] = useState(requestKey !== null);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState(openMode);

  useOnChange(open ? openMode : null, (mode) => {
    if (mode !== null) setViewMode(mode);
  });

  useOnChange(requestKey, (key) => {
    if (key === null) return;
    setLoading(true);
    setError('');
  });

  const loadTracking = useCallback(async () => {
    if (!trackingNumber && !orderId) return;

    await runTask(async () => {
      const params = new URLSearchParams();
      if (trackingNumber) params.set('trackingNumber', trackingNumber);
      if (orderId) params.set('orderId', orderId);

      const res = await fetch(`/api/courier/track?${params.toString()}`);
      const result = await res.json();

      if (res.ok && result.success) {
        setData(result);
        if (result.fetchError) {
          setError(result.fetchError);
        }
      } else {
        setError(result.error || 'Failed to fetch tracking data');
      }
    }, (err) => {
      console.error('Tracking fetch error:', err);
      setError('Unable to retrieve tracking updates.');
    }, () => {
      setLoading(false);
    });
  }, [trackingNumber, orderId]);

  const fetchTracking = () => {
    if (!trackingNumber && !orderId) return;
    setLoading(true);
    setError('');
    loadTracking();
  };

  useEffect(() => {
    if (!open) return;
    async function loadOnOpen() {
      await loadTracking();
    }
    loadOnOpen();
  }, [open, loadTracking]);

  // Determine effective courier and tracking number according to rules
  const effectiveCourier = data?.courierName || courierName || 'NOC';
  const effectiveTrackingNo = data?.trackingNumber || trackingNumber || '';
  const events = Array.isArray(data?.events) ? data.events : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85dvh] flex-col gap-0 overflow-hidden rounded-2xl bg-card p-0 sm:max-w-xl">
        <DialogHeader className="gap-3 border-b border-border p-5 pr-14">
          <div className="flex items-center gap-1">
            <DialogTitle><span className="type-title">Shipment tracking</span></DialogTitle>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={fetchTracking}
              disabled={loading}
              title="Refresh tracking status"
              aria-label="Refresh tracking status"
              className="-my-2 text-muted-foreground"
            >
              <RotateCw className={cn(loading && 'animate-spin')} />
            </Button>
          </div>

          <dl className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {orderId ? (
              <div>
                <dt className="text-xs text-muted-foreground">Order</dt>
                <dd className="font-semibold break-all">#{orderId}</dd>
              </div>
            ) : null}
            <div>
              <dt className="text-xs text-muted-foreground">Courier</dt>
              <dd className="font-semibold">{effectiveCourier}</dd>
            </div>
            {effectiveTrackingNo ? (
              <div>
                <dt className="text-xs text-muted-foreground">Tracking number</dt>
                <dd className="flex items-center gap-1 font-semibold tabular-nums">
                  <span className="break-all select-all">{effectiveTrackingNo}</span>
                  <CopyButton text={effectiveTrackingNo} className="-my-3" />
                </dd>
              </div>
            ) : null}
          </dl>

          {/* Exact courier wording or what the customer sees (admin only) */}
          {isAdmin ? (
            <ToggleGroup
              aria-label="Tracking view"
              variant="outline"
              spacing={2}
              value={[viewMode]}
              onValueChange={([mode]) => mode && setViewMode(mode)}
            >
              <ToggleGroupItem value="admin" className="px-3">Raw NOC (Admin)</ToggleGroupItem>
              <ToggleGroupItem value="customer" className="px-3">Customer View</ToggleGroupItem>
            </ToggleGroup>
          ) : null}
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">
          {loading ? (
            <div role="status" aria-label="Loading tracking" className="flex flex-col">
              {['9rem', '12rem', '8rem', '10rem'].map((width) => (
                <div key={width} className="flex gap-3 pb-6">
                  <span className="mt-1 size-3 shrink-0 rounded-full bg-border" />
                  <div className="min-w-0 flex-1">
                    <SkeletonLines className="text-sm" widths={[width]} />
                    <SkeletonLines className="text-xs" widths={['11rem']} />
                  </div>
                </div>
              ))}
            </div>
          ) : events.length === 0 ? (
            <div className="py-4">
              <p className="text-base font-semibold">{error || 'No tracking history yet'}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Parcel is booked with {effectiveCourier}. Checkpoints will update automatically once scanned at the courier hub.
              </p>
              <Button variant="outline" onClick={fetchTracking} className="mt-4">
                Check again
              </Button>
            </div>
          ) : (
            <ol>
              {withKeys(events, (event) => `${event.dateTime}-${event.status}`).map(({ item: event, key }, idx) => {
                const isLatest = idx === 0;

                // Admin gets exact raw NOC status & remarks; Customer gets clear friendly title & description
                let title = '';
                let subtitle = '';

                if (viewMode === 'admin') {
                  title = event.status || 'Status Update';
                  subtitle = cleanRemarks(event.remarks);
                } else {
                  const friendly = mapCourierEventForCustomer(event.status, event.remarks);
                  title = friendly.title;
                  subtitle = friendly.description;
                }

                const displayDate = formatEventDateTime(event.dateTime);
                const lowerTitle = title.toLowerCase();
                let latestDot = 'bg-info';
                if (lowerTitle.includes('return')) latestDot = 'bg-destructive';
                else if (lowerTitle.includes('delivered')) latestDot = 'bg-success';

                return (
                  <li key={key} className="group relative flex gap-3 pb-6 last:pb-0">
                    <span aria-hidden className="absolute top-4 bottom-0 left-[5.5px] w-px bg-border group-last:hidden" />
                    <span
                      aria-hidden
                      className={cn('relative mt-1 size-3 shrink-0 rounded-full', isLatest ? latestDot : 'border-2 border-field bg-card')}
                    />
                    <div className="min-w-0 flex-1">
                      <p className={cn('text-sm break-words', isLatest ? 'font-bold text-foreground' : 'font-medium text-muted-foreground')}>
                        {title}
                        {isLatest ? <span className="sr-only"> (latest update)</span> : null}
                      </p>
                      {subtitle ? <p className="text-sm text-muted-foreground">{subtitle}</p> : null}
                      {displayDate ? (
                        <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                          <time>{displayDate}</time>
                          {event.dateTime ? ` · ${formatSmartTimeAgo(event.dateTime)}` : ''}
                        </p>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
