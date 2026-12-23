import { productTags } from '@/features/product/product-cache';
import { categoryTags } from '@/features/category/category-cache';
import { cacheLife, cacheTag } from 'next/cache';

import { getSitemapCategories } from '@/features/category/category-queries';
import { getSitemapProducts } from '@/features/product/product-queries';
import { getSiteUrl } from '@/lib/siteUrl';

// Cached, and rebuilt when a product or category changes.
export default async function sitemap() {
  'use cache';
  cacheTag(productTags.all, productTags.lists, categoryTags.all);

  const rawBaseUrl = process.env.NEXT_PUBLIC_SITE_URL || getSiteUrl() || 'https://www.chinauniquestore.com';
  const baseUrl = String(rawBaseUrl).trim().replace(/\/$/, '');

  // Static core routes
  const staticRoutes = [
    '',
    '/products',
    '/categories',
    '/about-us',
    '/contact-us',
    '/faq',
    '/shipping-policy',
    '/refund-policy',
    '/privacy-policy',
    '/terms-of-service',
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' ? 'daily' : 'weekly',
    priority: route === '' ? 1.0 : 0.8,
  }));

  try {
    const [products, categories] = await Promise.all([getSitemapProducts(), getSitemapCategories()]);

    // Dynamic store product URLs
    const productRoutes = (products || []).map((product) => ({
      url: `${baseUrl}/products/${product.slug || product._id}`,
      lastModified: product.updatedAt ? new Date(product.updatedAt) : new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    }));

    // Dynamic store category URLs
    const categoryRoutes = (categories || []).map((cat) => ({
      url: `${baseUrl}/products?category=${encodeURIComponent(cat.slug || cat.name)}`,
      lastModified: cat.updatedAt ? new Date(cat.updatedAt) : new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

    cacheLife('foreverish');
    return [...staticRoutes, ...productRoutes, ...categoryRoutes];
  } catch (error) {
    console.error('Error generating sitemap:', error);
    cacheLife('minutes'); // Try the database again soon.
    return staticRoutes;
  }
}
