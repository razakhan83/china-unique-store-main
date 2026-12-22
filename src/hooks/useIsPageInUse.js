'use client';

import { startTransition, useEffect, useState } from 'react';

const ACTIVITY_EVENTS = ['pointerdown', 'pointermove', 'touchmove', 'scroll', 'keydown'];
const QUIET_PAGE_DELAY_MS = 6000;
const PAUSE_AFTER_ACTIVITY_MS = 400;

let isPageInUse = false;

/**
 * Turns true as soon as the shopper reaches for the header or the navigation bar, in the first
 * short pause after any other activity, or after a few quiet seconds. For things worth preparing in
 * advance (the cart, the menu) that must not slow down the page load or the first scroll.
 */
export function useIsPageInUse() {
  const [isInUse, setIsInUse] = useState(false);

  useEffect(() => {
    let timer = setTimeout(start, isPageInUse ? 0 : QUIET_PAGE_DELAY_MS);

    function handleActivity({ type, target }) {
      clearTimeout(timer);
      if (type.startsWith('pointer') && target.closest?.('header, nav')) start();
      else timer = setTimeout(start, PAUSE_AFTER_ACTIVITY_MS);
    }
    function stop() {
      clearTimeout(timer);
      ACTIVITY_EVENTS.forEach((name) => window.removeEventListener(name, handleActivity));
    }
    function start() {
      stop();
      isPageInUse = true;
      startTransition(() => setIsInUse(true));
    }

    ACTIVITY_EVENTS.forEach((name) => window.addEventListener(name, handleActivity, { passive: true }));
    return stop;
  }, []);

  return isInUse;
}
