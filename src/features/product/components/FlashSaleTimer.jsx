'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { Badge } from '@/components/ui/badge';
import { formatPrice } from '@/features/product/product-pricing';

function subscribeToClock(notify) {
  const timer = setInterval(notify, 1000);
  return () => clearInterval(timer);
}

const subscribeToNothing = () => () => {};

export function useFlashSaleActive(targetDate) {
  return useSyncExternalStore(
    targetDate ? subscribeToClock : subscribeToNothing,
    () => Boolean(targetDate) && new Date(targetDate).getTime() > Date.now(),
    () => Boolean(targetDate),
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
  const [totalSeconds, setTotalSeconds] = useState(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const tick = () => {
      const end = new Date(targetDate).getTime();
      if (!targetDate || Number.isNaN(end)) {
        setTotalSeconds(null);
        setChecked(true);
        return false;
      }
      const diff = end - Date.now();
      if (diff <= 0) {
        setTotalSeconds(null);
        setChecked(true);
        return false;
      }
      setTotalSeconds(Math.floor(diff / 1000));
      setChecked(true);
      return true;
    };

    if (!tick()) return undefined;

    const timer = setInterval(() => {
      if (!tick()) clearInterval(timer);
    }, 1000);

    return () => clearInterval(timer);
  }, [targetDate]);

  const remaining = totalSeconds != null ? {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  } : null;

  if (!remaining) {
    if (variant === 'full' && !checked) {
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
