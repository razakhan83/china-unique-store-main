import Link from 'next/link';
import { Banknote, PackageCheck, RotateCcw, Star, Truck } from 'lucide-react';

import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import ProductActions, { ProductShareButton, ProductWhatsAppTextLink } from '@/features/product/components/ProductActions';
import { ProductBreadcrumbSkeleton } from '@/features/product/components/ProductBreadcrumb';
import ProductGallery from '@/features/product/components/ProductGallery';
import ProductMetaTags from '@/features/product/components/ProductMetaTags';
import { ProductTabsSkeleton } from '@/features/product/components/ProductTabs';
import ProductViewTracking from '@/features/product/components/ProductViewTracking';
import { getProductCategories } from '@/features/product/product-categories';
import { formatPrice, getComparePrice, getSellingPrice } from '@/features/product/product-pricing';
import { getProductForPage } from '@/features/product/product-queries';
import { getProductReviewSummaryOrEmpty } from '@/features/product/product-review-summary';
import { CLAIM_WINDOW_DAYS, DELIVERY_DAYS_MAJOR_CITIES, DELIVERY_DAYS_OTHER_CITIES, DISPATCH_HOURS } from '@/features/settings/settings-policy';
import { getStoreSettings } from '@/features/settings/settings-queries';
import { cn } from '@/lib/utils';
import { withKeys } from '@/lib/withKeys';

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

/** Photos, name, price and buy buttons. `rating` is shown under the name and may load later. */
export async function ProductHero({ slug, rating }) {
  const [product, settings] = await Promise.all([getProductForPage(slug), getStoreSettings()]);

  const categoryLabel = getProductCategories(product)[0]?.name || '';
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

      <div className="flex flex-col gap-4 md:flex-row md:items-start md:gap-8 lg:gap-12">
        <div className="w-full md:w-1/2">
          <ProductGallery images={product.Images} product={clientProduct} />
        </div>

        <div className="flex w-full min-w-0 flex-col gap-6 md:sticky md:top-[calc(164px+var(--announcement-height))] md:w-1/2">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-2">
              <h1 className="type-section text-foreground wrap-anywhere">{product.Name}</h1>
              {rating}
            </div>
            <ProductShareButton product={clientProduct} />
          </div>

          <div className="flex flex-col gap-2">
            <ProductActions
              product={clientProduct}
              whatsappNumber={settings.whatsappNumber}
              storeName={settings.storeName}
              basePrice={price}
              compareAtPrice={compareAtPrice}
            />
            <ProductWhatsAppTextLink
              product={{ Name: product.Name }}
              whatsappNumber={settings.whatsappNumber}
              storeName={settings.storeName}
              className="self-center"
            />
          </div>

          <ul className="grid grid-cols-2 gap-x-4 gap-y-4">
            {STORE_PROMISES.map(({ Icon, title, detail }) => (
              <li key={title} className="flex items-start gap-2.5">
                <Icon className="mt-0.5 size-5 shrink-0 text-primary" strokeWidth={1.5} aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold leading-snug text-foreground">{title}</span>
                  <span className="block text-xs text-muted-foreground">{detail}</span>
                </span>
              </li>
            ))}
          </ul>

          <ProductFacts product={product} settings={settings} />
        </div>
      </div>
    </>
  );
}

const STORE_PROMISES = [
  { Icon: Banknote, title: 'Cash on delivery', detail: 'Pay when it arrives' },
  { Icon: PackageCheck, title: `Ships within ${DISPATCH_HOURS} hours`, detail: 'Once your order is confirmed' },
  { Icon: Truck, title: `${DELIVERY_DAYS_MAJOR_CITIES} day delivery`, detail: `Other cities ${DELIVERY_DAYS_OTHER_CITIES} days` },
  { Icon: RotateCcw, title: 'Damaged or wrong item?', detail: `Report within ${CLAIM_WINDOW_DAYS} days` },
];

export async function ProductRatingSummary({ slug }) {
  const product = await getProductForPage(slug);

  const reviewSummary = await getProductReviewSummaryOrEmpty(product._id);

  if (!reviewSummary.reviewCount) return <p className="text-sm text-muted-foreground">No reviews yet</p>;

  return (
    <a href="#product-reviews" className="group relative flex w-fit items-center gap-2 after:absolute after:-inset-3 after:content-['']">
      <span className="flex items-center text-rating" role="img" aria-label={`Rated ${Number(reviewSummary.averageRating || 0).toFixed(1)} out of 5`}>
        {Array.from({ length: 5 }).map((_, i) => (
          <Star key={i} className={cn('size-4 fill-current', i >= Math.round(reviewSummary.averageRating || 0) && 'text-border')} />
        ))}
      </span>
      <span className="text-sm text-muted-foreground transition-colors group-hover:text-primary">
        {reviewSummary.reviewCount} {reviewSummary.reviewCount === 1 ? 'review' : 'reviews'}
      </span>
    </a>
  );
}

const factTriggerClass = 'items-center py-3 text-base font-semibold text-foreground';

function ProductFacts({ product, settings }) {
  const threshold = Number(settings.freeShippingThreshold) || 0;
  const karachiFee = Number(settings.karachiDeliveryFee) || 200;
  const otherFee = Number(settings.outsideKarachiDeliveryFee) || 300;

  return (
    <Accordion type="multiple" className="border-y border-border">
      {(product.bulletPoints?.length > 0 || product.specifications?.length > 0) && (
        <AccordionItem value="details">
          <AccordionTrigger heading="h2" className={factTriggerClass}>Product details</AccordionTrigger>
          <AccordionContent className="flex flex-col gap-4 pb-4">
            {product.bulletPoints?.length > 0 && (
              <ul className="flex list-disc flex-col gap-1.5 pl-5 leading-relaxed text-muted-foreground marker:text-primary">
                {withKeys(product.bulletPoints, (bp) => bp).map(({ item: bp, key }) => (
                  <li key={key} className="wrap-anywhere">{bp}</li>
                ))}
              </ul>
            )}

            {product.specifications?.length > 0 && (
              <table className="w-full table-fixed text-left">
                <tbody className="divide-y divide-border">
                  {withKeys(product.specifications, (spec) => spec.name).map(({ item: spec, key }) => (
                    <tr key={key}>
                      <th scope="row" className="w-2/5 py-2 pr-4 align-top font-medium text-foreground wrap-anywhere">{spec.name}</th>
                      <td className="py-2 align-top text-muted-foreground wrap-anywhere">{spec.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </AccordionContent>
        </AccordionItem>
      )}

      <AccordionItem value="delivery">
        <AccordionTrigger heading="h2" className={factTriggerClass}>Delivery &amp; returns</AccordionTrigger>
        <AccordionContent className="pb-4">
          <ul className="flex flex-col gap-2 leading-relaxed text-muted-foreground">
            <li>Dispatched within {DISPATCH_HOURS} hours of confirmation.</li>
            <li>
              {DELIVERY_DAYS_MAJOR_CITIES} working days to major cities, {DELIVERY_DAYS_OTHER_CITIES} elsewhere.
            </li>
            <li>
              Delivery costs {formatPrice(karachiFee)} in Karachi and {formatPrice(otherFee)} elsewhere
              {threshold > 0 ? `, free on orders from ${formatPrice(threshold)}` : ''}.
            </li>
            <li>
              Report damaged or wrong items within {CLAIM_WINDOW_DAYS} days of delivery for a replacement.{' '}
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

/** Same columns, spacing and text sizes as the product page. */
export function ProductDetailSkeleton() {
  return (
    <>
      <div className="store-container hidden pt-6 md:block">
        <ProductBreadcrumbSkeleton />
      </div>

      <div className="store-container pb-10 pt-3 md:pb-14 md:pt-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:gap-8 lg:gap-12">
          <div className="flex w-full flex-col gap-3 md:w-1/2">
            <Skeleton className="aspect-square w-full rounded-xl" />
            <div className="hidden gap-3 md:flex">
              {[0, 1, 2].map((index) => (
                <Skeleton key={index} className="aspect-square w-[calc((100%-3rem)/5)] rounded-lg" />
              ))}
            </div>
          </div>

          <div className="flex w-full min-w-0 flex-col gap-6 md:w-1/2">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <SkeletonLines className="type-section" widths={['80%']} />
                <ProductRatingSummarySkeleton />
              </div>
              <Skeleton className="size-(--control-md) shrink-0 rounded-lg" />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-2">
                  <SkeletonLines className="text-2xl leading-tight" widths={['8em']} />
                  <SkeletonLines className="text-sm" widths={['4.5rem']} />
                </div>
                <div className="flex flex-col gap-3">
                  <div className="flex gap-3">
                    <Skeleton className="h-(--control-lg) w-[126px] shrink-0 rounded-lg" />
                    <Skeleton className="h-(--control-lg) flex-1 rounded-lg" />
                  </div>
                  <Skeleton className="h-(--control-lg) w-full rounded-lg" />
                </div>
              </div>
              <div className="flex h-(--control-md) items-center justify-center">
                <SkeletonLines className="text-sm" widths={['11rem']} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {[0, 1, 2, 3].map((index) => (
                <div key={index} className="flex items-start gap-2.5">
                  <Skeleton className="mt-0.5 size-5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <SkeletonLines className="text-sm leading-snug" widths={['7rem']} />
                    <SkeletonLines className="text-xs" widths={['6rem']} />
                  </div>
                </div>
              ))}
            </div>

            <div className="divide-y divide-border border-y border-border">
              {['7rem', '8rem'].map((width) => (
                <div key={width}>
                  <SkeletonLines className="border border-transparent py-3 text-base" widths={[width]} />
                </div>
              ))}
            </div>
          </div>
        </div>

        <ProductTabsSkeleton />
      </div>
    </>
  );
}

export function ProductRatingSummarySkeleton() {
  return <SkeletonLines className="text-sm" widths={['9rem']} />;
}
