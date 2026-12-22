import { cacheLife, cacheTag } from 'next/cache';
import { notFound, redirect, permanentRedirect } from 'next/navigation';

import StoreCustomPage from '@/components/StoreCustomPage';
import { getStoreCustomPageBySlug, getStoreSettings } from '@/lib/data';
import { pageMetadata } from '@/lib/siteSeo';
import { findUrlRedirect, isStaticStoreSlug } from '@/lib/storeRoutes';

export async function generateStaticParams() {
  const settings = await getStoreSettings();
  const pages = settings?.customPages || [];
  const filtered = pages
    .map((page) => ({ slug: page.slug }))
    .filter((p) => Boolean(p.slug) && !isStaticStoreSlug(p.slug));

  return filtered.length > 0 ? filtered : [{ slug: '__default__' }];
}

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const slug = resolvedParams?.slug;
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

export default async function DynamicCustomPage({ params }) {
  'use cache';
  cacheLife('foreverish');
  cacheTag('custom-pages', 'settings');

  const resolvedParams = await params;
  const slug = resolvedParams?.slug;

  if (!slug || isStaticStoreSlug(slug)) {
    notFound();
  }

  const [page, settings] = await Promise.all([
    getStoreCustomPageBySlug(slug),
    getStoreSettings(),
  ]);

  if (!page || page.isEnabled === false) {
    const match = findUrlRedirect(settings?.urlRedirects, slug);

    if (match?.targetPath) {
      if (match.statusCode === 302) {
        redirect(match.targetPath);
      } else {
        permanentRedirect(match.targetPath);
      }
    }

    notFound();
  }

  return <StoreCustomPage page={page} storeName={settings.storeName} />;
}
