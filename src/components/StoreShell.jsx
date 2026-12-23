import { Suspense } from 'react';
import { cacheLife, cacheTag } from 'next/cache';

import LayoutWrapper from '@/components/LayoutWrapper';
import TrackingScripts from '@/features/analytics/components/TrackingScripts';
import { categoryTags } from '@/features/category/category-cache';
import { getStoreCategories } from '@/features/category/category-queries';
import { settingsTags } from '@/features/settings/settings-cache';
import { getStoreSettings } from '@/features/settings/settings-queries';

/** The storefront frame: header, footer and tracking. Cached until a category or setting changes. */
export async function StoreShell({ children }) {
  'use cache';
  cacheLife('foreverish');
  cacheTag(categoryTags.all, settingsTags.all);

  const [categories, settings] = await Promise.all([getStoreCategories(), getStoreSettings()]);

  return (
    <>
      <LayoutWrapper categories={categories} settings={settings}>
        {children}
      </LayoutWrapper>
      {/* Draws nothing on the page, so it has no fallback. */}
      <Suspense>
        <TrackingScripts
          enabled={settings.trackingEnabled === true}
          facebookPixelId={settings.facebookPixelId}
          tiktokPixelId={settings.tiktokPixelId}
        />
      </Suspense>
    </>
  );
}
