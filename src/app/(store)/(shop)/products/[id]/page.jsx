import { cache, Suspense } from 'react';
import { Star } from 'lucide-react';
import { notFound } from 'next/navigation';

import CategoryProductSlider from '@/components/CategoryProductSlider';
import ProductCard from '@/components/ProductCard';
import ProductActions, { ProductSocialActions, ProductWhatsAppTextLink } from '@/components/ProductActions';
import ProductDescription from '@/components/ProductDescription';
import { DELIVERY_DAYS_MAJOR_CITIES, DELIVERY_DAYS_OTHER_CITIES, DISPATCH_HOURS, RETURN_WINDOW_DAYS } from '@/lib/storePolicy';
import Link from 'next/link';
import ProductDetailsTabs from '@/components/ProductDetailsTabs';
import ProductGallery from '@/components/ProductGallery';
import ProductViewTracking from '@/components/ProductViewTracking';
import ProductMetaTags from './ProductMetaTags';
import ProductReviews from '@/components/ProductReviews';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion';
import { getProductBySlug, getProductPrerenderParams, getProductReviewSummary, getRelatedProducts, getStoreSettings } from '@/lib/data';
import { getProductCategories } from '@/lib/productCategories';
import { formatRichTextDescriptionHtml, stripHtmlTags } from '@/lib/richText';
import { getSiteUrl } from '@/lib/siteUrl';
import { metadataTitle, SITE_NAME } from '@/lib/siteSeo';
import { getProductSocialShareImage } from '@/lib/cloudinaryImage';

import { formatPrice, getSellingPrice, getComparePrice } from '@/lib/pricing';
const siteUrl = getSiteUrl();
// Every product, with room to grow. Pages beyond this are built on their first visit.
const PRODUCT_PRERENDER_LIMIT = 200;
const EMPTY_REVIEW_SUMMARY = {
  averageRating: 0,
  reviewCount: 0,
};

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

function getProductJsonLd({ product, reviewSummary = null }) {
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

/** The fields the buttons, cart and wishlist use. Descriptions and SEO text stay on the server. */
function getClientProduct(product) {
  return {
    id: product.id,
    _id: product._id,
    slug: product.slug,
    Name: product.Name,
    Price: product.Price,
    compareAtPrice: product.compareAtPrice,
    Category: product.Category,
    Images: product.Images.slice(0, 2),
    StockStatus: product.StockStatus,
    showOnStore: product.showOnStore,
    discountPercentage: product.discountPercentage,
    isDiscounted: product.isDiscounted,
    discountedPrice: product.discountedPrice,
    discountType: product.discountType,
    discountEndsAt: product.discountEndsAt,
    packOptions: product.packOptions,
    variants: product.variants,
    tags: product.tags,
    primaryTag: product.primaryTag,
    isBestSelling: product.isBestSelling,
    isFreeDelivery: product.isFreeDelivery,
  };
}

async function getProductReviewSummarySafe(productId) {
  try {
    return await getProductReviewSummary(productId);
  } catch (error) {
    console.error(`[storefront/product] review summary fallback for ${productId}:`, error.message);
    return EMPTY_REVIEW_SUMMARY;
  }
}

async function getRelatedProductsSafe(input) {
  try {
    return await getRelatedProducts(input);
  } catch (error) {
    console.error(
      `[storefront/product] related products fallback for ${input?.excludeSlug || 'unknown-product'}:`,
      error.message,
    );
    return [];
  }
}

const getCachedProductBySlug = cache(getProductBySlug);

export async function generateStaticParams() {
  return getProductPrerenderParams(PRODUCT_PRERENDER_LIMIT);
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const product = await getCachedProductBySlug(id);

  if (!product) {
    return {
      title: 'Product not found',
    };
  }

  const reviewSummary = await getProductReviewSummarySafe(product._id);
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

export default async function ProductPage({ params }) {
  const { id: slug } = await params;
  const [product, settings] = await Promise.all([getCachedProductBySlug(slug), getStoreSettings()]);

  if (!product) {
    notFound();
  }

  const primaryCategory = getProductCategories(product)[0];
  const jsonLd = getProductJsonLd({ product, reviewSummary: null });

  return (
    <div className="product-detail-shell min-h-[100dvh] bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <div className="container mx-auto max-w-7xl px-4 pb-0 pt-1 md:pt-7">
        {/* Mobile top actions removed as per user request to maximize image space */}
        <div className="hidden md:block pb-1">
          <ProductBreadcrumb product={product} primaryCategory={primaryCategory} />
        </div>
      </div>

      <div className="container mx-auto max-w-7xl px-4 pb-[calc(env(safe-area-inset-bottom)+var(--mobile-bottom-nav-offset)+3.5rem)] pt-0 md:pb-8 md:pt-4">
        <ProductHeroSection
          product={product}
          settings={settings}
          categoryLabel={primaryCategory?.name || ''}
        />

        <div data-store-reveal>
        <Suspense fallback={<ProductTabsWrapper product={product} reviewSummary={EMPTY_REVIEW_SUMMARY} />}>
          <div className="store-fade">
            <ProductTabsWithReviews product={product} />
          </div>
        </Suspense>
        </div>
      </div>

      <div data-store-reveal>
      <Suspense fallback={<RelatedProductsSkeleton />}>
        <div className="store-fade">
        <RelatedProductsSection
          primaryCategory={primaryCategory}
          excludeSlug={product.slug}
        />
        </div>
      </Suspense>
      </div>
    </div>
  );
}

function ProductBreadcrumb({ product, primaryCategory }) {
  return (
    <Breadcrumb className="overflow-x-auto">
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="/">Home</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink href="/products">Products</BreadcrumbLink>
        </BreadcrumbItem>
        {primaryCategory ? (
          <>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href={`/products?category=${primaryCategory.id}`}>
                {primaryCategory.name}
              </BreadcrumbLink>
            </BreadcrumbItem>
          </>
        ) : null}
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>{product.Name}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}

async function ProductRatingSummary({ productId }) {
  const reviewSummary = await getProductReviewSummarySafe(productId);

  if (!reviewSummary.reviewCount) return null;

  return (
    <a href="#product-reviews" className="group -mt-1 flex w-fit items-center gap-2">
      <div className="flex items-center text-amber-400">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star key={i} className={`size-4 ${i < Math.round(reviewSummary.averageRating || 0) ? 'fill-current' : 'text-muted-foreground/30'}`} />
        ))}
      </div>
      <span className="text-sm font-medium text-muted-foreground transition-colors group-hover:text-primary">
        ({reviewSummary.reviewCount} {reviewSummary.reviewCount === 1 ? 'review' : 'reviews'})
      </span>
    </a>
  );
}

async function ProductTabsWithReviews({ product }) {
  const reviewSummary = await getProductReviewSummarySafe(product._id);
  return <ProductTabsWrapper product={product} reviewSummary={reviewSummary} />;
}

function ProductHeroSection({ product, settings, categoryLabel }) {
  const price = getSellingPrice(product);
  const availability = product.StockStatus === 'In Stock' ? 'in stock' : 'out of stock';
  const compareAtPrice = getComparePrice(product);
  const clientProduct = getClientProduct(product);

  return (
    <>
      <ProductMetaTags
        price={price}
        currency="PKR"
        availability={availability}
      />
      <ProductViewTracking
        enabled={settings.trackingEnabled === true}
        facebookPixelId={settings.facebookPixelId}
        tiktokPixelId={settings.tiktokPixelId}
        productId={String(product._id || product.id || product.slug)}
        name={product.Name}
        category={categoryLabel || 'Product'}
        value={price}
      />

      <div className="flex flex-col gap-3 md:flex-row md:items-start md:gap-8 lg:gap-12">
        <div className="w-full md:w-[50%] lg:w-[55%]">
          <ProductGallery images={product.Images} product={clientProduct} />
        </div>

        <div className="w-full md:w-[50%] lg:w-[45%]">
          <div className="flex flex-col gap-4 md:sticky md:top-[164px] md:gap-6">
            <div className="space-y-2 md:space-y-4">
              <div className="mt-2 flex items-start justify-between gap-4">
                <h1 className="text-2xl md:text-3xl font-bold leading-tight tracking-tight text-foreground sm:leading-tight md:leading-tight">
                  {product.Name}
                </h1>
                <ProductSocialActions product={clientProduct} className="mt-0.5 shrink-0 md:hidden" />
              </div>

              <Suspense fallback={null}>
                <ProductRatingSummary productId={product._id} />
              </Suspense>
            </div>

            {(product.bulletPoints?.length > 0 || product.specifications?.length > 0) && (
              <Accordion type="single" collapsible className="w-full mt-2">
                <AccordionItem value="details" className="border-b-0 border-t border-border">
                  <AccordionTrigger className="py-3 text-sm font-bold text-foreground">
                    Product Details
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="flex flex-col gap-5 pt-1 pb-2">
                      {product.bulletPoints?.length > 0 && (
                        <ul className="list-disc pl-5 space-y-1.5 text-sm leading-relaxed text-muted-foreground marker:text-primary">
                          {product.bulletPoints.map((bp, i) => (
                            <li key={i}>{bp}</li>
                          ))}
                        </ul>
                      )}
                      
                      {product.specifications?.length > 0 && (
                        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                          <table className="w-full text-left text-sm">
                            <tbody className="divide-y divide-border">
                              {product.specifications.map((spec, i) => (
                                <tr key={i} className="hover:bg-muted/30 transition-colors">
                                  <th className="px-4 py-3 font-semibold text-foreground w-[35%] border-r border-border bg-muted/10 align-top">
                                    {spec.name}
                                  </th>
                                  <td className="px-4 py-3 text-muted-foreground align-top">
                                    {spec.value}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            )}

            <div className="pt-2">
              <ProductActions 
                product={clientProduct} 
                whatsappNumber={settings.whatsappNumber} 
                storeName={settings.storeName} 
                basePrice={price}
                compareAtPrice={compareAtPrice}
              />
              <div className="mt-5 flex justify-center">
                <ProductWhatsAppTextLink 
                  product={{ Name: product.Name }}
                  whatsappNumber={settings.whatsappNumber}
                  storeName={settings.storeName}
                />
              </div>
            </div>

            <DeliveryAndReturns settings={settings} />
          </div>
        </div>
      </div>
    </>
  );
}

function DeliveryAndReturns({ settings }) {
  const threshold = Number(settings.freeShippingThreshold) || 0;
  const karachiFee = Number(settings.karachiDeliveryFee) || 200;
  const otherFee = Number(settings.outsideKarachiDeliveryFee) || 300;

  return (
    <Accordion type="single" collapsible className="w-full">
      <AccordionItem value="delivery" className="border-y border-border">
        <AccordionTrigger className="py-3 text-sm font-bold text-foreground">Delivery &amp; returns</AccordionTrigger>
        <AccordionContent>
          <ul className="space-y-2 pb-2 text-sm leading-relaxed text-muted-foreground">
            <li>Dispatched within {DISPATCH_HOURS} hours of confirmation.</li>
            <li>
              {DELIVERY_DAYS_MAJOR_CITIES} working days to major cities, {DELIVERY_DAYS_OTHER_CITIES} elsewhere.
            </li>
            <li>
              Delivery costs {formatPrice(karachiFee)} in Karachi and {formatPrice(otherFee)} elsewhere
              {threshold > 0 ? `, free on orders from ${formatPrice(threshold)}` : ''}.
            </li>
            <li>
              {RETURN_WINDOW_DAYS}-day replacement for damaged or wrong items.{' '}
              <Link href="/refund-policy" className="font-medium text-primary underline underline-offset-4">
                Refund policy
              </Link>
            </li>
          </ul>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

function ProductTabsWrapper({ product, reviewSummary }) {
  const descriptionHtml =
    formatRichTextDescriptionHtml(product.Description) ||
    'Discover the perfect addition to your collection. This premium item from China Unique Store is crafted with quality and elegance in mind.';

  return (
    <div id="product-reviews" className="scroll-mt-24 md:scroll-mt-32">
      <ProductDetailsTabs
        reviewCount={reviewSummary.reviewCount}
        detailsContent={null}
        descriptionContent={<ProductDescription html={descriptionHtml} />}
        reviewsContent={<ProductReviews productId={product._id} productName={product.Name} />}
      />
    </div>
  );
}

async function RelatedProductsSection({ primaryCategory, excludeSlug }) {
  const categorySlug = primaryCategory?.id || '';
  const relatedProducts = await getRelatedProductsSafe({
    category: categorySlug,
    excludeSlug,
    limit: 8,
  });

  if (!relatedProducts || relatedProducts.length === 0) {
    return null;
  }

  return (
    <div className="border-t border-border bg-primary/5 py-8 md:py-12">
      <div className="container mx-auto max-w-7xl px-4">
        <CategoryProductSlider
          categoryLabel="You May Also Like"
          kicker="More to Explore"
          viewAllHref={primaryCategory ? `/products?category=${primaryCategory.id}` : '/products'}
        >
          {relatedProducts.map((product, index) => (
            <ProductCard
              key={`${product.slug || product._id || product.id || 'item'}-${index}`}
              product={product}
              className="h-full shadow-none"
            />
          ))}
        </CategoryProductSlider>
      </div>
    </div>
  );
}

function RelatedProductsSkeleton() {
  return (
    <div className="border-t border-border bg-primary/5 py-8 md:py-12">
      <div className="container mx-auto max-w-7xl px-4">
        <div className="mb-6 flex items-center justify-between">
          <div className="space-y-1">
            <div className="h-3 w-20 rounded bg-muted animate-pulse" />
            <div className="h-6 w-44 rounded-lg bg-muted animate-pulse" />
          </div>
          <div className="h-7 w-20 rounded-lg bg-muted animate-pulse" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="space-y-2.5 rounded-2xl border border-border/60 bg-card p-2.5">
              <div className="aspect-square w-full rounded-xl bg-muted animate-pulse" />
              <div className="h-4 w-3/4 rounded bg-muted animate-pulse" />
              <div className="h-5 w-1/2 rounded bg-muted animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

