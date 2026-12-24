import Link from 'next/link';
import { Star } from 'lucide-react';

import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import ProductActions, { ProductSocialActions, ProductWhatsAppTextLink } from '@/features/product/components/ProductActions';
import { ProductBreadcrumbSkeleton } from '@/features/product/components/ProductBreadcrumb';
import ProductGallery from '@/features/product/components/ProductGallery';
import ProductMetaTags from '@/features/product/components/ProductMetaTags';
import { ProductTabsSkeleton } from '@/features/product/components/ProductTabs';
import ProductViewTracking from '@/features/product/components/ProductViewTracking';
import { getProductCategories } from '@/features/product/product-categories';
import { formatPrice, getComparePrice, getSellingPrice } from '@/features/product/product-pricing';
import { getProductForPage } from '@/features/product/product-queries';
import { getProductReviewSummaryOrEmpty } from '@/features/product/product-review-summary';
import { DELIVERY_DAYS_MAJOR_CITIES, DELIVERY_DAYS_OTHER_CITIES, DISPATCH_HOURS, RETURN_WINDOW_DAYS } from '@/features/settings/settings-policy';
import { getStoreSettings } from '@/features/settings/settings-queries';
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

              {rating}
            </div>

            {(product.bulletPoints?.length > 0 || product.specifications?.length > 0) && (
              <Accordion type="single" collapsible className="w-full mt-2">
                <AccordionItem value="details" className="border-b-0 border-t border-border">
                  <AccordionTrigger heading="h2" className="py-3 text-sm font-bold text-foreground">
                    Product Details
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="flex flex-col gap-5 pt-1 pb-2">
                      {product.bulletPoints?.length > 0 && (
                        <ul className="list-disc pl-5 space-y-1.5 text-sm leading-relaxed text-muted-foreground marker:text-primary">
                          {withKeys(product.bulletPoints, (bp) => bp).map(({ item: bp, key }) => (
                            <li key={key}>{bp}</li>
                          ))}
                        </ul>
                      )}
                      
                      {product.specifications?.length > 0 && (
                        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                          <table className="w-full text-left text-sm">
                            <tbody className="divide-y divide-border">
                              {withKeys(product.specifications, (spec) => spec.name).map(({ item: spec, key }) => (
                                <tr key={key} className="hover:bg-muted/30 transition-colors">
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

export async function ProductRatingSummary({ slug }) {
  const product = await getProductForPage(slug);

  const reviewSummary = await getProductReviewSummaryOrEmpty(product._id);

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

function DeliveryAndReturns({ settings }) {
  const threshold = Number(settings.freeShippingThreshold) || 0;
  const karachiFee = Number(settings.karachiDeliveryFee) || 200;
  const otherFee = Number(settings.outsideKarachiDeliveryFee) || 300;

  return (
    <Accordion type="single" collapsible className="w-full">
      <AccordionItem value="delivery" className="border-y border-border">
        <AccordionTrigger heading="h2" className="py-3 text-sm font-bold text-foreground">Delivery &amp; returns</AccordionTrigger>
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

/** Same columns, spacing and text sizes as the product page. */
export function ProductDetailSkeleton() {
  return (
    <>
      <div className="container mx-auto max-w-7xl px-4 pb-0 pt-1 md:pt-7">
        <div className="hidden pb-1 md:block">
          <ProductBreadcrumbSkeleton />
        </div>
      </div>

      <div className="container mx-auto max-w-7xl px-4 pb-[calc(env(safe-area-inset-bottom)+var(--mobile-bottom-nav-offset)+3.5rem)] pt-0 md:pb-8 md:pt-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:gap-8 lg:gap-12">
          <div className="flex w-full flex-col gap-3 md:w-[50%] lg:w-[55%]">
            <Skeleton className="aspect-square w-full rounded-xl" />
            <div className="-ml-4 hidden md:flex">
              {[0, 1, 2].map((index) => (
                <div key={index} className="basis-[33.33%] pl-4">
                  <Skeleton className="aspect-square w-full rounded-lg" />
                </div>
              ))}
            </div>
          </div>

          <div className="flex w-full flex-col gap-4 md:w-[50%] md:gap-6 lg:w-[45%]">
            <div className="mt-2 flex items-start justify-between gap-4">
              <SkeletonLines className="w-full text-2xl leading-tight md:hidden" widths={['92%', '55%']} />
              <SkeletonLines className="hidden w-full text-3xl leading-tight md:block" widths={['95%']} />
              <Skeleton className="mt-0.5 size-11 shrink-0 rounded-xl md:hidden" />
            </div>

            <div className="mt-2 border-t border-border">
              <SkeletonLines className="border border-transparent py-3 text-sm" widths={['6.5rem']} />
            </div>

            <div className="pt-2">
              <div className="flex flex-col gap-6 md:gap-8">
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <SkeletonLines className="text-lg sm:text-xl" widths={['4em']} />
                  <SkeletonLines className="text-[15px]" widths={['9.75rem']} />
                  <SkeletonLines className="ml-1 text-[13px]" widths={['6.75rem']} />
                </div>
                <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border">
                  {[0, 1, 2, 3].map((index) => (
                    <div key={index} className="flex items-start gap-2 bg-background px-2.5 py-3">
                      <Skeleton className="mt-px size-[18px] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <SkeletonLines className="text-xs leading-tight" widths={['6rem']} />
                        <SkeletonLines className="mt-0.5 text-[11px] leading-snug" widths={['6.5rem']} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4 pt-2">
                <div className="space-y-1.5">
                  <SkeletonLines className="text-sm" widths={['3.75rem']} />
                  <Skeleton className="h-11 w-32 rounded-lg" />
                </div>
                <div className="flex flex-col gap-3">
                  <Skeleton className="h-12 w-full rounded-xl" />
                  <Skeleton className="h-12 w-full rounded-xl" />
                </div>
              </div>
              </div>
              <div className="mt-5 flex justify-center">
                <SkeletonLines className="text-sm" widths={['13rem']} />
              </div>
            </div>

            <div className="border-y border-border">
              <SkeletonLines className="border border-transparent py-3 text-sm" widths={['7.5rem']} />
            </div>
          </div>
        </div>

        <ProductTabsSkeleton />
      </div>
    </>
  );
}

export function ProductRatingSummarySkeleton() {
  return (
    <div aria-hidden="true" className="-mt-1 flex h-5 w-fit items-center gap-2">
      <Skeleton className="h-4 w-20 rounded-full" />
      <Skeleton className="h-3.5 w-16 rounded-full" />
    </div>
  );
}
