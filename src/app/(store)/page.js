import { Suspense } from 'react';
import { ErrorBoundary } from '@/components/ui/error-boundary';
import AfterFirstPaint from '@/features/home/components/AfterFirstPaint';
import HomeBelowFold, { HomeFaqSkeleton, HomeStats, HomeStatsSkeleton } from '@/features/home/components/HomeBelowFold';
import HomeTrendingProducts, { HomeTrendingProductsSkeleton } from '@/features/home/components/HomeTrendingProducts';
import HomeSections from '@/features/home/components/HomeSections';
import { HOME_PRODUCT_SLIDER_CSS } from '@/features/home/home-product-slider-css';
import { SITE_DESCRIPTION, SITE_TITLE_DEFAULT } from '@/lib/siteSeo';

export const metadata = {
  title: {
    absolute: SITE_TITLE_DEFAULT,
  },
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: '/',
  },
};

export default function HomePage() {
  return (
    <>
      <style href="home-product-slider" precedence="default">{HOME_PRODUCT_SLIDER_CSS}</style>
      <h1 id="home-title" className="sr-only">{SITE_TITLE_DEFAULT}</h1>
      {/* No boundary here: the first screen has to be in the static HTML. */}
      <HomeSections />
      <AfterFirstPaint>
        <HomeSections isLowerPart />
        <div data-store-reveal>
          <ErrorBoundary title="Store highlights could not load">
            <Suspense
              fallback={
                <>
                  <HomeStatsSkeleton />
                  <HomeTrendingProductsSkeleton />
                  <HomeFaqSkeleton />
                </>
              }
            >
              <div className="store-fade">
                <HomeStats />
                <div id="store-marquee-wrapper" data-store-reveal>
                  <ErrorBoundary title="Trending products could not load">
                    <Suspense fallback={<HomeTrendingProductsSkeleton />}>
                      <div className="store-fade">
                        <HomeTrendingProducts />
                      </div>
                    </Suspense>
                  </ErrorBoundary>
                </div>
                <HomeBelowFold />
              </div>
            </Suspense>
          </ErrorBoundary>
        </div>
      </AfterFirstPaint>
    </>
  );
}
