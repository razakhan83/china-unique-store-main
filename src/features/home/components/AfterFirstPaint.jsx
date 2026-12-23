'use client';

import { useDeferredValue, useSyncExternalStore } from 'react';

const subscribeToNothing = () => () => {};

/**
 * Keeps the lower part of a long page out of the first render when the shopper arrives from
 * another page, so the top appears at once. The rest follows right after, before anyone can scroll to it.
 * On a full page load everything is in the HTML as usual.
 */
export default function AfterFirstPaint({ children }) {
  const isInitialLoad = useSyncExternalStore(subscribeToNothing, () => false, () => true);
  const isReady = useDeferredValue(true, isInitialLoad);

  // The tall placeholder keeps the footer out of sight and leaves room to restore the scroll position.
  return isReady ? children : <div aria-hidden="true" className="h-[600vh]" />;
}
