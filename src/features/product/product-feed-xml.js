function escapeXml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function generateCdata(text) {
  const safeText = String(text || '').replace(/]]>/g, ']]]]><![CDATA[>');
  return `<![CDATA[${safeText}]]>`;
}

/** Plain product catalog, served at /api/feeds/catalog.xml. */
export function renderCatalogFeedXml(feed, siteUrl) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title><![CDATA[${feed.storeName}]]></title>
    <link>${siteUrl}</link>
    <description><![CDATA[Product Catalog for ${feed.storeName}]]></description>
    ${feed.items.map(item => `
    <item>
      <g:id><![CDATA[${item.id}]]></g:id>
      <g:title><![CDATA[${item.title}]]></g:title>
      <g:description><![CDATA[${item.description}]]></g:description>
      <g:link><![CDATA[${item.link}]]></g:link>
      <g:image_link><![CDATA[${item.imageLink}]]></g:image_link>
      ${(item.additionalImageLinks || []).map(img => `<g:additional_image_link><![CDATA[${img}]]></g:additional_image_link>`).join('\n      ')}
      <g:brand><![CDATA[${item.brand || feed.storeName}]]></g:brand>
      <g:condition><![CDATA[${item.condition || 'new'}]]></g:condition>
      <g:availability><![CDATA[${item.availability || 'in stock'}]]></g:availability>
      <g:price><![CDATA[${item.price}]]></g:price>
      ${item.salePrice ? `<g:sale_price><![CDATA[${item.salePrice}]]></g:sale_price>` : ''}
      ${item.productType ? `<g:product_type><![CDATA[${item.productType}]]></g:product_type>` : ''}
    </item>`).join('')}
  </channel>
</rss>`;
}

function renderGoogleFeedItem(item) {
  const additionalImages = (item.additionalImageLinks || [])
    .map((url) => `\n    <g:additional_image_link>${escapeXml(url)}</g:additional_image_link>`)
    .join('');

  const availability = item.availability === 'in stock' ? 'in_stock' : 'out_of_stock';

  return `  <item>
    <g:id>${escapeXml(item.id)}</g:id>
    <g:title>${generateCdata(item.title)}</g:title>
    <g:description>${generateCdata(item.description)}</g:description>
    <g:link>${escapeXml(item.link)}</g:link>
    <g:image_link>${escapeXml(item.imageLink)}</g:image_link>${additionalImages}
    <g:condition>${item.condition || 'new'}</g:condition>
    <g:availability>${availability}</g:availability>
    <g:price>${item.price}</g:price>${item.salePrice ? `\n    <g:sale_price>${item.salePrice}</g:sale_price>` : ''}
    <g:brand>${generateCdata(item.brand)}</g:brand>${item.productType ? `\n    <g:product_type>${generateCdata(item.productType)}</g:product_type>` : ''}
  </item>`;
}

/** Google Merchant Center feed. */
export function renderGoogleFeedXml(feed, siteUrl) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${generateCdata(`${feed.storeName} Google Merchant Feed`)}</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>${generateCdata(`Product feed for Google Merchant Center - ${feed.storeName}`)}</description>
${feed.items.map(renderGoogleFeedItem).join('\n')}
  </channel>
</rss>`;
}

function renderFacebookFeedItem(item) {
  const additionalImages = item.additionalImageLinks
    .map((url) => `\n      <g:additional_image_link>${escapeXml(url)}</g:additional_image_link>`)
    .join('');

  return `  <item>
      <g:id>${escapeXml(item.id)}</g:id>
      <title>${escapeXml(item.title)}</title>
      <description>${escapeXml(item.description)}</description>
      <link>${escapeXml(item.link)}</link>
      <g:image_link>${escapeXml(item.imageLink)}</g:image_link>${additionalImages}
      <g:availability>${escapeXml(item.availability)}</g:availability>
      <g:condition>${escapeXml(item.condition)}</g:condition>
      <g:price>${escapeXml(item.price)}</g:price>${item.salePrice ? `\n      <g:sale_price>${escapeXml(item.salePrice)}</g:sale_price>` : ''}
      <g:brand>${escapeXml(item.brand)}</g:brand>
      <g:product_type>${escapeXml(item.productType)}</g:product_type>
    </item>`;
}

/** Facebook and Instagram shop feed. */
export function renderFacebookFeedXml(feed, siteUrl) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${escapeXml(feed.storeName)}</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>${escapeXml(`${feed.storeName} product catalog feed`)}</description>
${feed.items.map(renderFacebookFeedItem).join('\n')}
  </channel>
</rss>`;
}
