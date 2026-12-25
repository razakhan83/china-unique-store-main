'use client';

import { useSyncExternalStore } from 'react';
import { Badge } from '@/components/ui/badge';
import { formatPrice } from '@/features/product/product-pricing';

// One timer for every countdown, badge and price on the page. It runs only while one of them is shown.
const clockListeners = new Set();
let clockTimer = null;

function subscribeToClock(notify) {
  clockListeners.add(notify);
  clockTimer ??= setInterval(() => clockListeners.forEach((listener) => listener()), 1000);

  return () => {
    clockListeners.delete(notify);
    if (clockListeners.size === 0) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
  };
}

const subscribeToNothing = () => () => {};

export function useFlashSaleActive(targetDate) {
  return useSyncExternalStore(
    targetDate ? subscribeToClock : subscribeToNothing,
    () => Boolean(targetDate) && new Date(targetDate).getTime() > Date.now(),
    () => Boolean(targetDate),
  );
}

/** Whole seconds left, null once the sale is over, undefined on the server and while hydrating. */
function useSecondsLeft(targetDate) {
  return useSyncExternalStore(
    targetDate ? subscribeToClock : subscribeToNothing,
    () => {
      const left = targetDate ? new Date(targetDate).getTime() - Date.now() : 0;
      return left > 0 ? Math.floor(left / 1000) : null;
    },
    () => undefined,
  );
}

function pad(value) {
  return String(value).padStart(2, '0');
}

function timeLabel({ days, hours, minutes, seconds }) {
  const clock = [hours, minutes, seconds].map(pad).join(':');
  return days > 0 ? `${days}d ${clock}` : clock;
}

export default function FlashSaleTimer({ targetDate, variant = 'compact' }) {
  const totalSeconds = useSecondsLeft(targetDate);

  const remaining = totalSeconds != null ? {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  } : null;

  if (!remaining) {
    if (variant === 'full' && totalSeconds === undefined) {
      return <div className="h-5" aria-hidden="true" />;
    }
    return null;
  }

  const spoken = `Offer ends in ${timeLabel(remaining)}`;

  if (variant === 'full') {
    return (
      <p className="text-sm text-muted-foreground" role="timer" aria-label={spoken}>
        Offer ends in <span className="font-semibold text-foreground tabular-nums">{timeLabel(remaining)}</span>
      </p>
    );
  }

  if (variant === 'overlay') {
    return (
      <span
        className="inline-flex max-w-full items-center gap-1 rounded-md bg-card px-2 py-1 text-xs font-semibold whitespace-nowrap tabular-nums text-foreground"
        role="timer"
        aria-label={spoken}
      >
        <span className="font-medium text-muted-foreground">Ends</span>
        <span>{timeLabel(remaining)}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex h-6 items-center rounded-md border border-border bg-card px-2 text-xs font-semibold tabular-nums text-foreground" role="timer" aria-label={spoken}>
      {timeLabel(remaining)}
    </span>
  );
}

export function FlashSaleCardBadge({ percentage, endsAt }) {
  const active = useFlashSaleActive(endsAt);
  if (!active) return null;

  return (
    <Badge className="border-transparent bg-destructive text-destructive-foreground tabular-nums">
      {percentage}% off
    </Badge>
  );
}

export function FlashSaleCardPrice({ basePrice, salePrice, endsAt }) {
  const active = useFlashSaleActive(endsAt);
  const price = active ? salePrice : basePrice;

  return (
    <div className="flex min-h-10 min-w-0 flex-1 flex-col justify-end">
      {active && Number(basePrice) > Number(price) ? (
        <p className="text-xs text-muted-foreground line-through tabular-nums">
          <span className="sr-only">Was </span>
          {formatPrice(basePrice)}
        </p>
      ) : null}
      <p className="text-base font-bold leading-tight text-foreground tabular-nums">{formatPrice(price)}</p>
    </div>
  );
}
