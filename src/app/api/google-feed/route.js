import { renderGoogleFeedXml } from '@/features/product/product-feed-xml';
import { getCatalogFeed } from '@/features/product/product-queries';
import { getSiteUrl } from '@/lib/siteUrl';

export async function GET() {
  try {
    const siteUrl = getSiteUrl();
    const feed = await getCatalogFeed(siteUrl);

    return new Response(renderGoogleFeedXml(feed, siteUrl), {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  } catch (error) {
    console.error('Error generating Google feed:', error);
    return new Response('Error generating Google feed', { status: 500 });
  }
}
