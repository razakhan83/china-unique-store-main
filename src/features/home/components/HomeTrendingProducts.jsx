import { cacheLife, cacheTag } from 'next/cache';
import Image from 'next/image';
import Link from '@/components/IntentLink';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import { HOME_PAGE_LIFE } from '@/features/home/home-cache';
import SectionHeader from '@/features/home/components/SectionHeader';
import { FlashSaleCardPrice } from '@/features/product/components/FlashSaleTimer';
import ProductCardAddToCartButton from '@/features/product/components/ProductCardAddToCartButton';
import { productTags } from '@/features/product/product-cache';
import { formatPrice, getComparePrice, getSellingPrice } from '@/features/product/product-pricing';
import { getProductsList } from '@/features/product/product-queries';
import { CLOUDINARY_IMAGE_PRESETS, optimizeCloudinaryUrl } from '@/lib/cloudinaryImage';
import { cn } from '@/lib/utils';

const ROW_COUNT = 8;
const PHONE_ROW_COUNT = 4;

const GRID_CLASS = 'grid gap-4 md:gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-10';
const LEAD_CLASS = 'flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card md:flex-row lg:flex-col';
const LEAD_IMAGE_CLASS = 'relative block aspect-square w-full shrink-0 overflow-hidden bg-muted md:w-2/5 lg:aspect-auto lg:min-h-64 lg:w-full lg:flex-1';
const LIST_CLASS = 'grid min-w-0 md:grid-cols-2 md:gap-x-8';
const ROW_CLASS = 'flex min-w-0 items-center gap-3 border-t border-border py-3';
const THUMB_CLASS = 'relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted md:size-22';

const hiddenOnPhones = (index) => index >= PHONE_ROW_COUNT && 'max-md:hidden';
const isInStock = (product) => product.StockStatus !== 'Out of Stock' && getSellingPrice(product) > 0;
const hrefOf = (product) => `/products/${product.slug || product.id}`;

function Price({ product }) {
  const price = getSellingPrice(product);
  const comparePrice = getComparePrice(product);

  if (product.isDiscounted && product.discountType === 'time-based' && product.discountEndsAt) {
    return <FlashSaleCardPrice basePrice={product.Price} salePrice={price} endsAt={product.discountEndsAt} />;
  }

  return (
    <p className="flex flex-wrap items-baseline gap-x-2 tabular-nums">
      <span className="text-base font-bold text-foreground">{formatPrice(price)}</span>
      {comparePrice ? (
        <span className="text-xs text-muted-foreground line-through">
          <span className="sr-only">Was </span>
          {formatPrice(comparePrice)}
        </span>
      ) : null}
    </p>
  );
}

function ProductImage({ product, preset, sizes }) {
  const url = product.Images[0]?.url;
  if (!url) return null;
  return <Image src={optimizeCloudinaryUrl(url, preset)} alt="" fill sizes={sizes} loading="lazy" className="object-cover" />;
}

function LeadProduct({ product }) {
  return (
    <article className={LEAD_CLASS}>
      <Link href={hrefOf(product)} tabIndex={-1} aria-hidden="true" className={LEAD_IMAGE_CLASS}>
        <ProductImage
          product={product}
          preset={CLOUDINARY_IMAGE_PRESETS.productGalleryMain}
          sizes="(max-width: 767px) 100vw, (max-width: 1023px) 40vw, 440px"
        />
      </Link>
      <div className="flex min-w-0 items-center justify-between gap-4 p-4 md:flex-1 md:p-5 lg:flex-none">
        <div className="min-w-0">
          <h3 className="type-title">
            <Link href={hrefOf(product)} className="line-clamp-2 hover:text-primary">{product.Name}</Link>
          </h3>
          <div className="mt-1">
            <Price product={product} />
          </div>
        </div>
        <ProductCardAddToCartButton product={product} />
      </div>
    </article>
  );
}

function ProductRow({ product, className }) {
  return (
    <li className={cn(ROW_CLASS, className)}>
      <Link href={hrefOf(product)} tabIndex={-1} aria-hidden="true" className={THUMB_CLASS}>
        <ProductImage product={product} preset={CLOUDINARY_IMAGE_PRESETS.productGalleryThumb} sizes="88px" />
      </Link>
      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-medium">
          <Link href={hrefOf(product)} className="line-clamp-2 hover:text-primary">{product.Name}</Link>
        </h3>
        <div className="mt-1">
          <Price product={product} />
        </div>
      </div>
      <ProductCardAddToCartButton product={product} />
    </li>
  );
}

export default async function HomeTrendingProducts() {
  'use cache';
  cacheLife(HOME_PAGE_LIFE);
  cacheTag(productTags.all, productTags.lists);

  const { items } = await getProductsList({ limit: 24, sort: 'newest' });
  const [lead, ...rest] = items.filter(isInStock).slice(0, ROW_COUNT + 1);
  if (!lead) return null;

  return (
    <section className="store-section bg-background">
      <div className="store-container">
        <SectionHeader title="Trending products" viewAllHref="/products" />
        <div className={GRID_CLASS}>
          <LeadProduct product={lead} />
          <ul className={LIST_CLASS}>
            {rest.map((product, index) => (
              <ProductRow key={product.id} product={product} className={hiddenOnPhones(index)} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function HomeTrendingProductsSkeleton() {
  return (
    <div aria-hidden="true" className="store-section bg-background">
      <div className="store-container">
        <div className="mb-5 flex h-9 items-center justify-between gap-4 md:mb-6">
          <SkeletonLines className="type-section w-[10em]" />
          <Skeleton className="h-9 w-24 rounded-lg" />
        </div>
        <div className={GRID_CLASS}>
          <div className={LEAD_CLASS}>
            <Skeleton className={cn(LEAD_IMAGE_CLASS, 'rounded-none')} />
            <div className="flex min-w-0 items-center justify-between gap-4 p-4 md:flex-1 md:p-5 lg:flex-none">
              <div className="min-w-0 flex-1">
                <SkeletonLines className="type-title" widths={['70%']} />
                <SkeletonLines className="mt-1 text-base" widths={['5em']} />
              </div>
              <Skeleton className="size-8 shrink-0 rounded-full sm:size-10" />
            </div>
          </div>
          <div className={LIST_CLASS}>
            {Array.from({ length: ROW_COUNT }, (_, index) => (
              <div key={index} className={cn(ROW_CLASS, hiddenOnPhones(index))}>
                <Skeleton className={THUMB_CLASS} />
                <div className="min-w-0 flex-1">
                  <SkeletonLines className="text-sm" widths={['90%']} />
                  <SkeletonLines className="mt-1 text-base" widths={['4em']} />
                </div>
                <Skeleton className="size-8 shrink-0 rounded-full sm:size-10" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
