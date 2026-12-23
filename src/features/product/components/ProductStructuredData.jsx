import { getProductJsonLd } from '@/features/product/product-metadata';
import { getProductForPage } from '@/features/product/product-queries';

export async function ProductStructuredData({ slug }) {
  const product = await getProductForPage(slug);
  if (!product) return null;

  const jsonLd = getProductJsonLd({ product, reviewSummary: null });
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
    />
  );
}
