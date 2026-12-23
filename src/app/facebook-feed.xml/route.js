import { renderFacebookFeedXml } from '@/features/product/product-feed-xml';
import { getCatalogFeed } from '@/features/product/product-queries';
import { getSiteUrl } from '@/lib/siteUrl';

export async function GET() {
  const siteUrl = getSiteUrl();
  const feed = await getCatalogFeed(siteUrl);

  return new Response(renderFacebookFeedXml(feed, siteUrl), {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
