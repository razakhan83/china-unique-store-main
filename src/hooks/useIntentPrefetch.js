'use client';

import { useSharedIntentPrefetch } from '@/components/IntentPrefetchProvider';

/** Returns props for a button that leads to `href`, so the page loads before the click ends. See IntentLink. */
export function useIntentPrefetch() {
  const sharedPrefetch = useSharedIntentPrefetch();

  return (href) => {
    if (!sharedPrefetch) return {};
    const prefetch = () => sharedPrefetch(href);
    return { onPointerEnter: prefetch, onFocus: prefetch };
  };
}
