import 'server-only';
import { getProductCategories } from '@/features/product/product-categories';
import { formatPrice, getSellingPrice } from '@/features/product/product-pricing';
import { getProductForPage, getProductPrerenderParams } from '@/features/product/product-queries';
import { getProductReviewSummaryOrEmpty } from '@/features/product/product-review-summary';
import { getProductSocialShareImage } from '@/lib/cloudinaryImage';
import { stripHtmlTags } from '@/lib/richText';
import { metadataTitle, SITE_NAME } from '@/lib/siteSeo';
import { getSiteUrl } from '@/lib/siteUrl';

const siteUrl = getSiteUrl();
// Every product, with room to grow. Pages beyond this are built on their first visit.
const PRODUCT_PRERENDER_LIMIT = 200;

/** The product pages built ahead of time. */
export function getProductStaticParams() {
  return getProductPrerenderParams(PRODUCT_PRERENDER_LIMIT);
}

function getProductUrl(product) {
  const rawSlug = String(product.slug || product.customSlug || product._id || '').trim();
  const slug = rawSlug.startsWith('/') ? rawSlug.slice(1) : rawSlug;
  return `${getSiteUrl()}/products/${slug}`;
}

function getProductDescription(product) {
  return (
    product.seoDescription ||
    stripHtmlTags(product.Description) ||
    `Buy ${product.Name} from ${SITE_NAME}.`
  );
}

function getProductTitle(product) {
  return metadataTitle(product.seoTitle || product.Name);
}

function getCanonicalUrl(product) {
  const canonicalUrl = product.seoCanonicalUrl?.trim();
  if (canonicalUrl) {
    if (/^https?:\/\//i.test(canonicalUrl)) return canonicalUrl;
    const clean = canonicalUrl.startsWith('/') ? canonicalUrl.slice(1) : canonicalUrl;
    return `${getSiteUrl()}/${clean}`;
  }

  return getProductUrl(product);
}

function getProductKeywords(product, categories) {
  const keywords = (product.seoKeywords || '')
    .split(',')
    .map((keyword) => keyword.trim())
    .filter(Boolean);

  if (keywords.length > 0) {
    return keywords;
  }

  return [product.Name, ...categories.map((category) => category.name).filter(Boolean)];
}

function getShareDescription(product) {
  if (product.seoOgDescription?.trim()) {
    return product.seoOgDescription.trim();
  }
  const sellingPrice = getSellingPrice(product);
  const plainDescription = product.seoDescription?.trim() || stripHtmlTags(product.Description);
  if (sellingPrice > 0) {
    return `Price: ${formatPrice(sellingPrice)}. ${plainDescription || `Buy online from ${SITE_NAME}.`}`;
  }
  return getProductDescription(product);
}

function getPrimaryImage(product) {
  let rawUrl = '';
  if (product.seoOgImage && typeof product.seoOgImage === 'string' && !product.seoOgImage.startsWith('data:')) {
    rawUrl = product.seoOgImage.trim();
  }

  if (!rawUrl && Array.isArray(product.Images)) {
    const validImage = product.Images.find((img) => img?.url && typeof img.url === 'string' && !img.url.startsWith('data:'));
    if (validImage) {
      rawUrl = validImage.url.trim();
    }
  }

  if (!rawUrl || rawUrl.startsWith('data:')) {
    return `${siteUrl}/opengraph-image.png`;
  }

  const optimized = getProductSocialShareImage(
    rawUrl,
    product.seoOgImageRatio === '1:1' ? '1:1' : '1.91:1',
    product.seoOgImageFit || 'cover'
  );
  if (optimized && optimized.startsWith('/')) {
    return `${siteUrl}${optimized}`;
  }
  return optimized;
}

/** Structured data for search engines: the product and its breadcrumb. */
export function getProductJsonLd({ product, reviewSummary = null }) {
  const categories = getProductCategories(product);
  const categoryNames = categories.map((category) => category.name).filter(Boolean);
  const keywords = getProductKeywords(product, categories);
  const price = getSellingPrice(product);
  const productTitle = getProductTitle(product);
  const productUrl = getCanonicalUrl(product);
  const primaryCategory = categories[0];

  const productSchema = {
    '@type': 'Product',
    name: productTitle,
    description: getProductDescription(product),
    image: product.Images?.map((image) => image.url).filter(Boolean) || [],
    sku: product.slug || product._id,
    category: categoryNames[0] || undefined,
    keywords: keywords.join(', '),
    brand: {
      '@type': 'Brand',
      name: SITE_NAME,
    },
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: 'PKR',
      price,
      availability:
        product.StockStatus === 'In Stock'
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
  };

  if (reviewSummary?.reviewCount > 0) {
    productSchema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: Number(reviewSummary.averageRating.toFixed(1)),
      reviewCount: reviewSummary.reviewCount,
    };
  }

  const breadcrumbItems = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: siteUrl,
    },
    {
      '@type': 'ListItem',
      position: 2,
      name: 'Products',
      item: `${siteUrl}/products`,
    },
  ];

  if (primaryCategory) {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 3,
      name: primaryCategory.name,
      item: `${siteUrl}/products?category=${encodeURIComponent(primaryCategory.slug || primaryCategory.id || primaryCategory.name)}`,
    });
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 4,
      name: productTitle,
      item: productUrl,
    });
  } else {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 3,
      name: productTitle,
      item: productUrl,
    });
  }

  const breadcrumbSchema = {
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbItems,
  };

  return {
    '@context': 'https://schema.org',
    '@graph': [productSchema, breadcrumbSchema],
  };
}

export async function getProductMetadata(slug) {
  const product = await getProductForPage(slug);

  if (!product) {
    return {
      title: 'Product not found',
    };
  }

  const reviewSummary = await getProductReviewSummaryOrEmpty(product._id);
  const categories = getProductCategories(product);
  const productTitle = getProductTitle(product);
  const socialTitle = product.seoOgTitle?.trim() || product.seoTitle?.trim() || product.Name;
  const productUrl = getCanonicalUrl(product);
  const productImage = getPrimaryImage(product);
  const shareDescription = getShareDescription(product);
  const keywords = getProductKeywords(product, categories);
  const price = Number(product.discountedPrice ?? product.Price ?? 0);
  const availability = product.StockStatus === 'In Stock' ? 'in stock' : 'out of stock';

  const isSquare = product.seoOgImageRatio === '1:1';
  const ogWidth = isSquare ? 800 : 1200;
  const ogHeight = isSquare ? 800 : 630;
  const isJpg =
    productImage.includes('f_jpg') ||
    productImage.includes('res.cloudinary.com') ||
    productImage.toLowerCase().includes('.jpg') ||
    productImage.toLowerCase().includes('.jpeg');
  const imageType = isJpg
    ? 'image/jpeg'
    : productImage.toLowerCase().includes('.png')
      ? 'image/png'
      : 'image/jpeg';

  return {
    title: productTitle,
    description: getProductDescription(product),
    keywords,
    alternates: {
      canonical: productUrl,
    },
    openGraph: {
      title: socialTitle,
      description: shareDescription,
      type: 'website',
      url: productUrl,
      siteName: SITE_NAME,
      images: [
        {
          url: productImage,
          secureUrl: productImage,
          width: ogWidth,
          height: ogHeight,
          type: imageType,
          alt: socialTitle,
        },
      ],
    },
    twitter: {
      card: isSquare ? 'summary' : 'summary_large_image',
      title: socialTitle,
      description: shareDescription,
      images: [productImage],
    },
    other: {
      'og:image:secure_url': productImage,
      'og:image:type': imageType,
      'image_src': productImage,
      'product:price:amount': String(price),
      'product:price:currency': 'PKR',
      'product:availability': availability,
      ...(reviewSummary.reviewCount > 0
        ? {
            'product:rating:value': reviewSummary.averageRating.toFixed(1),
            'product:rating:count': String(reviewSummary.reviewCount),
          }
        : {}),
    },
  };
}

export function getCatalogMetadata({ category, search, price }) {
  // Filtered and searched listings are thin copies of the catalog: keep them out of
  // the index and point search engines at the main catalog URL.
  const filteredListing = {
    alternates: { canonical: '/products' },
    robots: { index: false, follow: true },
  };

  if (price === 'under300' || price === 'under-300' || price === 'dollar-store' || price === 'dollar') {
    return {
      title: 'Dollar Store (Under Rs 300)',
      description: `Browse budget-friendly essentials under Rs 300 at ${SITE_NAME}.`,
      ...filteredListing,
    };
  }

  if (search) {
    return {
      title: `Search results for "${search}"`,
      description: `Browse matching products for "${search}" at ${SITE_NAME}.`,
      ...filteredListing,
    };
  }

  if (category && category !== 'all') {
    return {
      title: category === 'new-arrivals' ? 'New Arrivals' : 'Products',
      description: `Browse products by category at ${SITE_NAME}.`,
      alternates: { canonical: `/products?category=${encodeURIComponent(category)}` },
    };
  }

  return {
    title: 'All Products',
    description: `Browse the complete ${SITE_NAME} catalog.`,
    alternates: { canonical: '/products' },
  };
}

export function getSearchMetadata(query) {
  if (query) {
    return {
      title: `Search results for "${query}"`,
      description: `Browse matching products for "${query}" at ${SITE_NAME} with best prices and fast shipping.`,
      alternates: { canonical: '/search' },
      robots: { index: false, follow: true },
    };
  }

  return {
    title: `Search Products`,
    description: `Search quality kitchenware, household items, tools, and unique lifestyle essentials at ${SITE_NAME}.`,
    alternates: { canonical: '/search' },
    robots: { index: false, follow: true },
  };
}
