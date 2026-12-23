import { Suspense } from 'react';
import AfterFirstPaint from '@/features/home/components/AfterFirstPaint';
import HomeBelowFold, { HomeStats } from '@/features/home/components/HomeBelowFold';
import HomeProductMarquee, { HomeProductMarqueeSkeleton } from '@/features/home/components/HomeProductMarquee';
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
          <Suspense>
            <div className="store-fade">
              <HomeStats />
              <div id="store-marquee-wrapper" data-store-reveal>
                <Suspense fallback={<HomeProductMarqueeSkeleton />}>
                  <div className="store-fade">
                    <HomeProductMarquee />
                  </div>
                </Suspense>
              </div>
              <HomeBelowFold />
            </div>
          </Suspense>
        </div>
      </AfterFirstPaint>
    </>
  );
}
