'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { Badge } from '@/components/ui/badge';
import { formatPrice } from '@/features/product/product-pricing';

const MAX_TIMEOUT_MS = 2_147_483_647;

// One timer for visible countdowns. Pauses automatically when the tab is hidden or no timer is visible.
const clockListeners = new Set();
let clockTimer = null;
let visibilityBound = false;

function startClock() {
  if (clockTimer != null || clockListeners.size === 0) return;
  if (typeof document !== 'undefined' && document.hidden) return;
  clockTimer = setInterval(() => clockListeners.forEach((listener) => listener()), 1000);
}

function stopClock() {
  if (clockTimer != null) {
    clearInterval(clockTimer);
    clockTimer = null;
  }
}

function handleVisibilityChange() {
  if (document.hidden) {
    stopClock();
  } else {
    clockListeners.forEach((listener) => listener());
    startClock();
  }
}

function subscribeToClock(notify) {
  clockListeners.add(notify);
  if (!visibilityBound && typeof document !== 'undefined') {
    visibilityBound = true;
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }
  startClock();

  return () => {
    clockListeners.delete(notify);
    if (clockListeners.size === 0) {
      stopClock();
    }
  };
}

// Single expiry timeout per target timestamp so badges and prices never re-render every second.
const expirySubscribers = new Map();

function subscribeToExpiry(targetMs, notify) {
  if (!Number.isFinite(targetMs)) return () => {};
  let entry = expirySubscribers.get(targetMs);
  if (!entry) {
    entry = { listeners: new Set(), timer: null };
    expirySubscribers.set(targetMs, entry);
  }
  entry.listeners.add(notify);

  const schedule = () => {
    if (entry.timer != null) clearTimeout(entry.timer);
    const delay = targetMs - Date.now();
    if (delay <= 0) {
      entry.timer = null;
      return;
    }
    entry.timer = setTimeout(() => {
      if (targetMs - Date.now() > 0) {
        schedule();
      } else {
        entry.timer = null;
        entry.listeners.forEach((listener) => listener());
      }
    }, Math.min(delay + 20, MAX_TIMEOUT_MS));
  };

  if (entry.timer == null) schedule();

  return () => {
    entry.listeners.delete(notify);
    if (entry.listeners.size === 0) {
      if (entry.timer != null) clearTimeout(entry.timer);
      expirySubscribers.delete(targetMs);
    }
  };
}

const subscribeToNothing = () => () => {};

function toTargetMs(targetDate) {
  if (!targetDate) return NaN;
  const ms = targetDate instanceof Date ? targetDate.getTime() : new Date(targetDate).getTime();
  return Number.isFinite(ms) ? ms : NaN;
}

export function useFlashSaleActive(targetDate) {
  const targetMs = toTargetMs(targetDate);
  return useSyncExternalStore(
    Number.isFinite(targetMs) ? (notify) => subscribeToExpiry(targetMs, notify) : subscribeToNothing,
    () => Number.isFinite(targetMs) && targetMs > Date.now(),
    () => Boolean(targetDate),
  );
}

/** Whole seconds left, null once the sale is over, undefined on the server and while hydrating. */
function useSecondsLeft(targetDate, shouldTick = false) {
  const targetMs = toTargetMs(targetDate);
  return useSyncExternalStore(
    shouldTick && Number.isFinite(targetMs) ? subscribeToClock : subscribeToNothing,
    () => {
      const left = Number.isFinite(targetMs) ? targetMs - Date.now() : 0;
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
  const [node, setNode] = useState(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { rootMargin: '100px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);

  const totalSeconds = useSecondsLeft(targetDate, isVisible);

  const remaining = totalSeconds != null ? {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  } : null;

  if (!remaining) {
    if (variant === 'full' && totalSeconds === undefined) {
      return <div ref={setNode} className="h-5" aria-hidden="true" />;
    }
    return null;
  }

  const spoken = `Offer ends in ${timeLabel(remaining)}`;

  if (variant === 'full') {
    return (
      <p ref={setNode} className="text-sm text-muted-foreground" role="timer" aria-label={spoken}>
        Offer ends in <span className="font-semibold text-foreground tabular-nums">{timeLabel(remaining)}</span>
      </p>
    );
  }

  if (variant === 'overlay') {
    return (
      <span
        ref={setNode}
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
    <span ref={setNode} className="inline-flex h-6 items-center rounded-md border border-border bg-card px-2 text-xs font-semibold tabular-nums text-foreground" role="timer" aria-label={spoken}>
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
