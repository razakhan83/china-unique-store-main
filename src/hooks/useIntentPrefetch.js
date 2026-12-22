'use client';

import { useRouter } from 'next/navigation';

/** Returns props for a button that leads to `href`, so the page loads before the click ends. See IntentLink. */
export function useIntentPrefetch() {
  const router = useRouter();

  return (href) => {
    const prefetch = () => router.prefetch(href, { kind: 'full' });
    return { onPointerEnter: prefetch, onFocus: prefetch };
  };
}
