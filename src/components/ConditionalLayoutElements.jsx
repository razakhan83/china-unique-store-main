'use client';

import { usePathname } from 'next/navigation';
import { Suspense } from 'react';

function ConditionalLayoutInner({ children }) {
  const pathname = usePathname();
  if (pathname?.startsWith('/checkout')) return null;
  
  return <>{children}</>;
}

/**
 * Hides its children on the checkout. The path is only unknown while a page with a dynamic
 * segment loads, and the checkout has none, so visible children can already be shown then.
 */
export default function ConditionalLayoutElements({ children, showWhileLoading = false }) {
  return (
    <Suspense fallback={showWhileLoading ? children : undefined}>
      <ConditionalLayoutInner>{children}</ConditionalLayoutInner>
    </Suspense>
  );
}

function HomeOnlyLayoutInner({ children }) {
  const pathname = usePathname();
  if (pathname !== '/') return null;

  return <>{children}</>;
}

/** The path is always known on the home page, so other pages have nothing to show while it loads. */
export function HomeOnlyLayoutElements({ children }) {
  return (
    <Suspense>
      <HomeOnlyLayoutInner>{children}</HomeOnlyLayoutInner>
    </Suspense>
  );
}
