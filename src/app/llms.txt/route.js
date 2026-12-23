import { getStoreCategories } from '@/features/category/category-queries';
import { SITE_DESCRIPTION, SITE_NAME } from '@/lib/siteSeo';
import { getSiteUrl } from '@/lib/siteUrl';

const linkText = (value) => String(value || '').replace(/[[\]\\]/g, '').replace(/\s+/g, ' ').trim();

/** A short Markdown guide to the store for AI assistants (https://llmstxt.org). */
export async function GET() {
  const siteUrl = getSiteUrl();
  const categories = await getStoreCategories();
  const link = (label, path) => `- [${linkText(label)}](${siteUrl}${path})`;

  const sections = [
    `# ${SITE_NAME}`,
    `> ${SITE_DESCRIPTION}`,
    ['## Shop', link('All products', '/products'), link('All categories', '/categories')].join('\n'),
    categories.length > 0 && [
      '## Categories',
      ...categories.map((category) => link(category.label, `/products?category=${encodeURIComponent(category.id)}`)),
    ].join('\n'),
    [
      '## Help and policies',
      link('About us', '/about-us'),
      link('Contact us', '/contact-us'),
      link('Frequently asked questions', '/faq'),
      link('Shipping policy', '/shipping-policy'),
      link('Refund policy', '/refund-policy'),
      link('Privacy policy', '/privacy-policy'),
      link('Terms of service', '/terms-of-service'),
    ].join('\n'),
    ['## Optional', link('Sitemap', '/sitemap.xml')].join('\n'),
  ];

  return new Response(`${sections.filter(Boolean).join('\n\n')}\n`, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
