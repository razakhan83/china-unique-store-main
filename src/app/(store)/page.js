import { cacheLife, cacheTag } from 'next/cache';
import { Suspense } from 'react';
import AfterFirstPaint from '@/components/home/AfterFirstPaint';
import HomeSectionRenderer from '@/components/home/HomeSectionRenderer';
import HomeBelowFold from '@/components/home/HomeBelowFold';
import { getStorefrontHomePage } from '@/lib/data';
import { SITE_DESCRIPTION, SITE_TITLE_DEFAULT } from '@/lib/siteSeo';

const FIRST_SCREEN_SECTIONS = 3;

export const metadata = {
  title: {
    absolute: SITE_TITLE_DEFAULT,
  },
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: '/',
  },
};

export default async function HomePage() {
  'use cache';
  // Rebuilt in the background once a day so the order and review counts stay current.
  cacheLife({ stale: 60 * 60 * 24 * 30, revalidate: 60 * 60 * 24, expire: 60 * 60 * 24 * 365 * 2 });
  cacheTag('home-page-v3', 'settings', 'products', 'product-lists');

  const homeData = await getStorefrontHomePage().catch(() => ({ sections: [] }));
  const sections = homeData?.sections || [];

  return (
    <>
      <h1 id="home-title" className="sr-only">{SITE_TITLE_DEFAULT}</h1>
      <HomeSectionRenderer sections={sections.slice(0, FIRST_SCREEN_SECTIONS)} />
      <AfterFirstPaint>
        <HomeSectionRenderer sections={sections.slice(FIRST_SCREEN_SECTIONS)} isLowerPart />
        <div data-store-reveal>
          <Suspense fallback={null}>
            <div className="store-fade">
              <HomeBelowFold />
            </div>
          </Suspense>
        </div>
      </AfterFirstPaint>
    </>
  );
}
