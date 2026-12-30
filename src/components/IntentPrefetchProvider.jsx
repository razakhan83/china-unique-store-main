'use client';

import { createContext, useCallback, useContext } from 'react';
import { useRouter } from 'next/navigation';

const IntentPrefetchContext = createContext(null);

/** Shares one router.prefetch function across all IntentLink instances in the store layout. */
export function IntentPrefetchProvider({ children }) {
  const router = useRouter();
  const prefetch = useCallback(
    (href) => {
      if (href) router.prefetch(href, { kind: 'full' });
    },
    [router],
  );

  return (
    <IntentPrefetchContext.Provider value={prefetch}>
      {children}
    </IntentPrefetchContext.Provider>
  );
}

export function useSharedIntentPrefetch() {
  return useContext(IntentPrefetchContext);
}
