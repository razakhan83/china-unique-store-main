import { Suspense } from 'react';

import { ErrorBoundary } from '@/components/ui/error-boundary';
import { ProductBreadcrumb } from '@/features/product/components/ProductBreadcrumb';
import { ProductDetailSkeleton, ProductHero, ProductRatingSummary, ProductRatingSummarySkeleton } from '@/features/product/components/ProductHero';
import { ProductStructuredData } from '@/features/product/components/ProductStructuredData';
import { ProductTabs, ProductTabsSkeleton } from '@/features/product/components/ProductTabs';
import { RelatedProducts, RelatedProductsSkeleton } from '@/features/product/components/RelatedProducts';
import { getProductMetadata, getProductStaticParams } from '@/features/product/product-metadata';

export function generateStaticParams() {
  return getProductStaticParams();
}

export function generateMetadata({ params }) {
  return params.then(({ id }) => getProductMetadata(id));
}

export default function ProductPage({ params }) {
  return (
    <div className="product-detail-shell min-h-[100dvh] bg-background">
      <Suspense fallback={<ProductDetailSkeleton />}>
        {params.then(({ id }) => (
          <>
            <ProductStructuredData slug={id} />

            <div className="container mx-auto max-w-7xl px-4 pb-0 pt-1 md:pt-7">
              {/* Mobile top actions removed as per user request to maximize image space */}
              <div className="hidden md:block pb-1">
                <ProductBreadcrumb slug={id} />
              </div>
            </div>

            <div className="container mx-auto max-w-7xl px-4 pb-[calc(env(safe-area-inset-bottom)+var(--mobile-bottom-nav-offset)+3.5rem)] pt-0 md:pb-8 md:pt-4">
              <ProductHero
                slug={id}
                rating={
                  <Suspense fallback={<ProductRatingSummarySkeleton />}>
                    <ProductRatingSummary slug={id} />
                  </Suspense>
                }
              />

              <div data-store-reveal>
                <ErrorBoundary title="The description and reviews could not load">
                  <Suspense fallback={<ProductTabsSkeleton />}>
                    <div className="store-fade">
                      <ProductTabs slug={id} />
                    </div>
                  </Suspense>
                </ErrorBoundary>
              </div>
            </div>

            <div data-store-reveal>
              <ErrorBoundary title="Related products could not load">
                <Suspense fallback={<RelatedProductsSkeleton />}>
                  <div className="store-fade">
                    <RelatedProducts slug={id} />
                  </div>
                </Suspense>
              </ErrorBoundary>
            </div>
          </>
        ))}
      </Suspense>
    </div>
  );
}
