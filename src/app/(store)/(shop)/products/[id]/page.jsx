import { Suspense } from 'react';

import { ErrorBoundary } from '@/components/ui/error-boundary';
import { ProductBreadcrumb } from '@/features/product/components/ProductBreadcrumb';
import { ProductDetailSkeleton, ProductHero, ProductRatingSummary, ProductRatingSummarySkeleton } from '@/features/product/components/ProductHero';
import { ProductStructuredData } from '@/features/product/components/ProductStructuredData';
import { ProductTabs, ProductTabsSkeleton } from '@/features/product/components/ProductTabs';
import { RelatedProducts, RelatedProductsSkeleton } from '@/features/product/components/RelatedProducts';
import ProductPageScrollReset from '@/features/product/components/ProductPageScrollReset';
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
      <Suspense>
        <ProductPageScrollReset />
      </Suspense>
      <Suspense fallback={<ProductDetailSkeleton />}>
        {params.then(({ id }) => (
          <>
            <ProductStructuredData slug={id} />

            {/* The path is left out on phones, so the photo starts at the top. */}
            <div className="store-container hidden pt-6 md:block">
              <ProductBreadcrumb slug={id} />
            </div>

            <div className="store-container pb-10 pt-3 md:pb-14 md:pt-4">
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
