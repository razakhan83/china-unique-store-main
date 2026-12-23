import 'server-only';
import { DEFAULT_CUSTOM_PAGES, getCustomPageBySlug } from '@/features/settings/settings-custom-pages';
import { getStoreCustomPageBySlug, getStoreSettings } from '@/features/settings/settings-queries';
import { pageMetadata } from '@/lib/siteSeo';
import { isStaticStoreSlug } from '@/lib/storeRoutes';

/** Metadata for a built-in text page such as the policies. */
export async function getTextPageMetadata(slug, fallbackTitle) {
  const page = await getStoreCustomPageBySlug(slug);

  return pageMetadata({
    canonical: `/${slug}`,
    title: page?.seoTitle || page?.title || fallbackTitle,
    description: page?.seoDescription || page?.description || '',
  });
}

export async function getAboutUsMetadata() {
  try {
    return await getTextPageMetadata('about-us', 'About Us');
  } catch {
    const fallbackPage = getCustomPageBySlug(DEFAULT_CUSTOM_PAGES, 'about-us');
    return pageMetadata({
      canonical: '/about-us',
      title: fallbackPage?.seoTitle || 'About Us',
      description: fallbackPage?.seoDescription || '',
    });
  }
}

export async function getFaqMetadata() {
  const page = await getStoreCustomPageBySlug('faq');

  return pageMetadata({
    canonical: '/faq',
    title: page?.seoTitle || page?.title || 'Frequently Asked Questions',
    description: page?.seoDescription || 'Find quick answers about shipping, delivery times, cash on delivery, returns, and product usage.',
  });
}

/** Metadata for a page made in the admin. Unknown and disabled pages have none. */
export async function getCustomPageMetadata(slug) {
  if (!slug || isStaticStoreSlug(slug)) {
    return {};
  }
  const page = await getStoreCustomPageBySlug(slug);

  if (!page || page.isEnabled === false) {
    return {};
  }

  return pageMetadata({
    canonical: `/${String(page.slug || slug).replace(/^\/+/, '')}`,
    title: page.seoTitle || page.title || 'Store Page',
    description: page.seoDescription || page.description || '',
  });
}

/** Params for the pages made in the admin, so they are built ahead of time. */
export async function getCustomPageStaticParams() {
  const settings = await getStoreSettings();
  const pages = settings?.customPages || [];
  const filtered = pages
    .map((page) => ({ slug: page.slug }))
    .filter((p) => Boolean(p.slug) && !isStaticStoreSlug(p.slug));

  return filtered.length > 0 ? filtered : [{ slug: '__default__' }];
}
