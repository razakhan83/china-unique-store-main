'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { trackPageViewEvent } from '@/features/analytics/analytics-client-tracking';

function firePageView({ tiktokPixelId }) {
  if (tiktokPixelId && typeof window.ttq?.page === 'function') {
    window.ttq.page();
  }

  trackPageViewEvent();
}

export default function TrackingPageView({ enabled, tiktokPixelId }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!enabled) return;
    firePageView({ tiktokPixelId });
  }, [enabled, pathname, searchParams, tiktokPixelId]);

  return null;
}
