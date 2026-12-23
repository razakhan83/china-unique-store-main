import { Suspense } from 'react';
import { StoreCustomPageOrRedirect, StoreCustomPageSkeleton } from '@/features/settings/components/StoreCustomPage';
import { getCustomPageMetadata, getCustomPageStaticParams } from '@/features/settings/settings-metadata';

export function generateStaticParams() {
  return getCustomPageStaticParams();
}

export function generateMetadata({ params }) {
  return params.then(({ slug }) => getCustomPageMetadata(slug));
}

export default function DynamicCustomPage({ params }) {
  return (
    <Suspense fallback={<StoreCustomPageSkeleton />}>
      {params.then(({ slug }) => <StoreCustomPageOrRedirect slug={slug} />)}
    </Suspense>
  );
}
