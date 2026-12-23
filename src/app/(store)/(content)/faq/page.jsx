import { Suspense } from 'react';
import { FaqPage, FaqPageSkeleton } from '@/features/settings/components/FaqPage';
import { getFaqMetadata } from '@/features/settings/settings-metadata';

export function generateMetadata() {
  return getFaqMetadata();
}

export default function Page() {
  return (
    <Suspense fallback={<FaqPageSkeleton />}>
      <FaqPage />
    </Suspense>
  );
}
