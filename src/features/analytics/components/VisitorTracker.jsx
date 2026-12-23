'use client';

import { useVisitorTracker } from '@/features/analytics/hooks/use-visitor-tracker';

export default function VisitorTracker() {
  useVisitorTracker();
  return null;
}

