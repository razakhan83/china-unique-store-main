'use client';

import { startTransition, useEffect, useState } from 'react';

const ACTIVITY_EVENTS = ['pointerdown', 'pointermove', 'touchmove', 'scroll', 'keydown'];
const QUIET_PAGE_DELAY_MS = 6000;
const PAUSE_AFTER_ACTIVITY_MS = 400;

let isPageInUse = false;
let listenersAttached = false;
let sharedTimer = null;
const subscribers = new Set();

function notifyAll() {
  stopShared();
  isPageInUse = true;
  for (const notify of subscribers) notify();
  subscribers.clear();
}

function handleActivity({ type, target }) {
  clearTimeout(sharedTimer);
  if (type.startsWith('pointer') && target?.closest?.('header, nav')) notifyAll();
  else sharedTimer = setTimeout(notifyAll, PAUSE_AFTER_ACTIVITY_MS);
}

function stopShared() {
  clearTimeout(sharedTimer);
  sharedTimer = null;
  if (!listenersAttached) return;
  listenersAttached = false;
  ACTIVITY_EVENTS.forEach((name) => window.removeEventListener(name, handleActivity));
}

/**
 * Turns true as soon as the shopper reaches for the header or the navigation bar, in the first
 * short pause after any other activity, or after a few quiet seconds. For things worth preparing in
 * advance (the cart, the menu) that must not slow down the page load or the first scroll.
 */
export function useIsPageInUse() {
  const [isInUse, setIsInUse] = useState(isPageInUse);

  useEffect(() => {
    if (isPageInUse) {
      startTransition(() => setIsInUse(true));
      return;
    }

    const notify = () => startTransition(() => setIsInUse(true));
    subscribers.add(notify);

    if (!listenersAttached) {
      listenersAttached = true;
      sharedTimer = setTimeout(notifyAll, QUIET_PAGE_DELAY_MS);
      ACTIVITY_EVENTS.forEach((name) => window.addEventListener(name, handleActivity, { passive: true }));
    }

    return () => {
      subscribers.delete(notify);
      if (subscribers.size === 0) stopShared();
    };
  }, []);

  return isInUse;
}
