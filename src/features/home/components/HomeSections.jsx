import { cacheLife, cacheTag } from 'next/cache';
import HomeSectionRenderer, { isProductSection } from '@/features/home/components/HomeSectionRenderer';
import { HOME_PAGE_LIFE, homeTags } from '@/features/home/home-cache';
import { getStorefrontHomePage } from '@/features/home/home-queries';
import { productTags } from '@/features/product/product-cache';
import { settingsTags } from '@/features/settings/settings-cache';

const FIRST_SCREEN_SECTIONS = 3;

/** The sections picked in the admin: the first screen, or with `isLowerPart` everything after it. */
export default async function HomeSections({ isLowerPart = false }) {
  'use cache';
  cacheLife(HOME_PAGE_LIFE);
  cacheTag(homeTags.storefront, settingsTags.all, productTags.all, productTags.lists);

  const homeData = await getStorefrontHomePage().catch(() => ({ sections: [] }));
  const sections = homeData?.sections || [];
  const firstScreen = sections.slice(0, FIRST_SCREEN_SECTIONS);

  return (
    <HomeSectionRenderer
      sections={isLowerPart ? sections.slice(FIRST_SCREEN_SECTIONS) : firstScreen}
      isLowerPart={isLowerPart}
      productSectionsBefore={isLowerPart ? firstScreen.filter(isProductSection).length : 0}
    />
  );
}
