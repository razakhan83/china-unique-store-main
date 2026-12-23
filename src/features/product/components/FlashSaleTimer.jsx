'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { Badge } from '@/components/ui/badge';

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

function timeParts(remaining) {
  return [
    remaining.days > 0 ? `${remaining.days}d` : null,
    pad(remaining.hours),
    pad(remaining.minutes),
    pad(remaining.seconds),
  ].filter(Boolean);
}

function timeLabel(remaining) {
  return timeParts(remaining).join(':');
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
      return <div className="h-7" aria-hidden="true" />;
    }
    return null;
  }

  const spoken = `Offer ends in ${timeLabel(remaining)}`;

  if (variant === 'full') {
    const parts = [
      remaining.days > 0 ? { val: pad(remaining.days), lbl: 'd' } : null,
      { val: pad(remaining.hours), lbl: 'h' },
      { val: pad(remaining.minutes), lbl: 'm' },
      { val: pad(remaining.seconds), lbl: 's' }
    ].filter(Boolean);

    return (
      <div className="flex flex-wrap items-center gap-2.5" aria-label={spoken}>
        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
          Ends in:
        </span>
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          {parts.map((part, index) => (
            <div key={part.lbl} className="flex items-center gap-1.5">
              {index > 0 ? <span className="text-muted-foreground/40 font-bold mb-[2px]">:</span> : null}
              <span className="inline-flex h-[26px] min-w-[26px] items-baseline justify-center gap-0.5 rounded md:rounded-md bg-muted px-1.5 py-0.5 text-[13px] font-bold tabular-nums text-foreground shadow-none border border-border">
                {part.val}<span className="text-[10px] font-bold uppercase text-muted-foreground">{part.lbl}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'overlay') {
    return (
      <span
        className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-background/95 px-2.5 py-1 text-[11px] font-semibold leading-none tabular-nums text-foreground shadow-sm ring-1 ring-border/50"
        aria-label={spoken}
      >
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Ends</span>
        <span>{timeLabel(remaining)}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex h-6 items-center rounded-full border border-border bg-card px-2 text-[11px] font-semibold tabular-nums text-foreground" aria-label={spoken}>
      {timeLabel(remaining)}
    </span>
  );
}

import { formatPrice } from '@/features/product/product-pricing';
const formatRupee = formatPrice;

export function FlashSaleCardBadge({ percentage, endsAt }) {
  const active = useFlashSaleActive(endsAt);
  if (!active) return null;

  return (
    <Badge className="pointer-events-auto rounded bg-destructive text-destructive-foreground px-2 py-0.5 text-[11px] sm:text-[11px] font-bold tracking-wide shadow-sm border-none">
      {percentage}% OFF
    </Badge>
  );
}

export function FlashSaleCardPrice({ basePrice, salePrice, endsAt }) {
  const active = useFlashSaleActive(endsAt);
  const price = active ? salePrice : basePrice;

  return (
    <div className="flex min-w-0 flex-1 flex-col items-start gap-1 sm:gap-1.5">
      <p className="text-sm font-bold leading-none tabular-nums text-foreground @min-[260px]:text-[15px] sm:text-base">
        {formatRupee(price)}
      </p>
      {active && Number(basePrice) > Number(price) ? (
        <p className="text-[10px] font-normal leading-none text-muted-foreground/60 line-through @min-[260px]:text-[11px] sm:text-[13px]">
          {formatRupee(basePrice)}
        </p>
      ) : null}
    </div>
  );
}

