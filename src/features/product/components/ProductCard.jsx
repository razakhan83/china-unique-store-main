"use client";

import { memo, useState } from "react";
import Image from "next/image";
import Link from '@/components/IntentLink';
import { Badge } from "@/components/ui/badge";
import { Skeleton, SkeletonLines } from "@/components/ui/skeleton";
import { ImageIcon, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import ProductCardAddToCartButton from "@/features/product/components/ProductCardAddToCartButton";
import ProductWishlistButton from "@/features/product/components/ProductWishlistButton";
import { CLOUDINARY_IMAGE_PRESETS, optimizeCloudinaryUrl } from "@/lib/cloudinaryImage";
import { normalizeProductImages } from "@/features/product/product-images";
import { getProductTagById } from "@/features/product/product-labels";
import FlashSaleTimer, { FlashSaleCardBadge, FlashSaleCardPrice } from "@/features/product/components/FlashSaleTimer";
import { formatPrice, getSellingPrice, getComparePrice } from "@/features/product/product-pricing";

// Two cards per row on phones, up to five on computers.
const CARD_SIZES = "(min-width: 1440px) 260px, (min-width: 1280px) 18vw, (min-width: 1024px) 24vw, (min-width: 640px) 33vw, 50vw";

/** One label in the corner of the photo, the most useful one: not available, on sale, then what the store marked it as. */
function CornerBadge({ product, isUnavailable, isFlashSale, hasDiscount }) {
  if (isUnavailable) {
    return <Badge variant="outline" className="border-transparent bg-foreground text-background">Out of stock</Badge>;
  }
  if (isFlashSale) {
    return <FlashSaleCardBadge percentage={product.discountPercentage} endsAt={product.discountEndsAt} />;
  }
  if (hasDiscount) {
    return (
      <Badge className="border-transparent bg-destructive text-destructive-foreground tabular-nums">
        {product.discountPercentage}% off
      </Badge>
    );
  }
  const tag = product.primaryTag ? getProductTagById(product.primaryTag) : null;
  // Free delivery has its own line under the name.
  const label = tag && tag.id !== 'free-shipping' ? tag.label : product.isBestSelling ? 'Best seller' : '';
  return label ? <Badge variant="outline" className="bg-card text-primary">{label}</Badge> : null;
}

const ProductCard = memo(function ProductCard({ product, className = "", imageBg, sizes = CARD_SIZES, isPreviewMode = false, priority = false, eager = priority, onNavigate }) {
  const [showSecondary, setShowSecondary] = useState(false);
  const productName = product.Name || product.name || "Unknown";
  const normalizedImages = normalizeProductImages(product?.Images);
  const primaryImage = normalizedImages[0] || null;
  const secondaryImage = normalizedImages[1] || null;

  const primaryImageSrc = primaryImage?.url
    ? optimizeCloudinaryUrl(primaryImage.url, CLOUDINARY_IMAGE_PRESETS.productCard)
    : "";
  const secondaryImageSrc = secondaryImage?.url
    ? optimizeCloudinaryUrl(secondaryImage.url, CLOUDINARY_IMAGE_PRESETS.productCard)
    : "";
  const productPrice = product.Price || product.price || 0;
  const sellingPrice = getSellingPrice(product);
  const compareAtPrice = getComparePrice(product);
  const productSlug = product.slug || product._id || product.id;
  const productHref = `/products/${productSlug}`;

  const isFlashSale = product.discountType === "time-based" && product.discountEndsAt && product.isDiscounted;
  const hasDiscount = Boolean(product.isDiscounted && product.discountPercentage > 0);
  const reviewCount = Number(product.reviewCount || 0);
  const averageRating = Number(product.averageRating || 0);
  const ratingLabel = reviewCount > 0 && averageRating > 0 ? averageRating.toFixed(1) : "";
  const isUnavailable = product.StockStatus === "Out of Stock" || product.showOnStore === false || !sellingPrice || sellingPrice <= 0;
  const hasFreeDelivery = Boolean(product.isFreeDelivery || product.primaryTag === 'free-shipping');
  const revealSecondary = secondaryImageSrc && !isUnavailable ? () => setShowSecondary(true) : undefined;

  return (
    <div
      data-slot="card"
      onPointerEnter={revealSecondary}
      onFocus={revealSecondary}
      className={cn(
        "product-card-surface group relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card text-card-foreground transition-colors hover:border-field has-[h3_a:focus-visible]:border-ring has-[h3_a:focus-visible]:ring-3 has-[h3_a:focus-visible]:ring-ring/65",
        className
      )}
      draggable={false}
    >
      <div className="relative">
        <div className="pointer-events-none absolute left-2 top-2 z-10 flex max-w-[calc(100%-3.5rem)]">
          <CornerBadge product={product} isUnavailable={isUnavailable} isFlashSale={isFlashSale} hasDiscount={hasDiscount} />
        </div>

        <ProductWishlistButton product={product} />

        <Link
          href={productHref}
          onNavigate={onNavigate}
          scroll={true}
          tabIndex={-1}
          aria-label={productName}
          className="relative block aspect-square w-full overflow-hidden bg-card"
          style={imageBg ? { backgroundColor: imageBg } : undefined}
          draggable={false}
        >
          {primaryImageSrc ? (
            <>
              <Image
                src={primaryImageSrc}
                alt={productName}
                fill
                draggable={false}
                sizes={sizes}
                fetchPriority={priority ? "high" : "auto"}
                loading={eager ? "eager" : "lazy"}
                decoding="async"
                className={cn("object-cover", isUnavailable && "opacity-60")}
              />
              {showSecondary && secondaryImageSrc && !isUnavailable && (
                <div className="absolute inset-0 hidden md:block">
                  <Image
                    src={secondaryImageSrc}
                    alt=""
                    fill
                    draggable={false}
                    sizes={sizes}
                    decoding="async"
                    className="object-cover opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                  />
                </div>
              )}
            </>
          ) : (
            <span className="flex size-full items-center justify-center">
              <ImageIcon className="size-10 text-field-strong" strokeWidth={1.5} aria-hidden="true" />
            </span>
          )}

          {isFlashSale && !isUnavailable ? (
            <span className="pointer-events-none absolute inset-x-2 bottom-2 z-20 flex">
              <FlashSaleTimer targetDate={product.discountEndsAt} variant="overlay" />
            </span>
          ) : null}
        </Link>
      </div>

      <div data-slot="card-content" className="flex flex-1 flex-col gap-1.5 p-3">
        <h3 className="line-clamp-2 text-sm font-medium leading-snug text-foreground wrap-anywhere">
          <Link
            href={productHref}
            onNavigate={onNavigate}
            scroll={true}
            className="outline-none"
            title={productName}
            draggable={false}
          >
            {productName}
          </Link>
        </h3>

        {ratingLabel || hasFreeDelivery ? (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
            {ratingLabel ? (
              <span className="inline-flex items-center gap-1 text-muted-foreground tabular-nums">
                <Star className="size-3.5 fill-rating text-rating" aria-hidden="true" />
                <span className="sr-only">Rated</span>
                {ratingLabel}
                <span aria-hidden="true">({reviewCount.toLocaleString('en-PK')})</span>
              </span>
            ) : null}
            {hasFreeDelivery ? <span className="font-medium text-success">Free delivery</span> : null}
          </div>
        ) : null}

        {!isPreviewMode && (
          <div className="mt-auto flex items-end justify-between gap-2 pt-1.5">
            {isFlashSale ? (
              <FlashSaleCardPrice
                basePrice={productPrice}
                salePrice={sellingPrice}
                endsAt={product.discountEndsAt}
              />
            ) : (
              <CardPrice price={sellingPrice} compareAt={compareAtPrice} />
            )}
            <ProductCardAddToCartButton product={product} isOutOfStock={isUnavailable} />
          </div>
        )}
      </div>
    </div>
  );
});

export default ProductCard;

function CardPrice({ price, compareAt }) {
  return (
    <div className="flex min-h-10 min-w-0 flex-1 flex-col justify-end">
      {price > 0 ? (
        <>
          {compareAt ? (
            <p className="text-xs text-muted-foreground line-through tabular-nums">
              <span className="sr-only">Was </span>
              {formatPrice(compareAt)}
            </p>
          ) : null}
          <p className="text-base font-bold leading-tight text-foreground tabular-nums">{formatPrice(price)}</p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Price on request</p>
      )}
    </div>
  );
}

/** Same boxes and text sizes as ProductCard, so the grid keeps its height when products arrive. */
export function ProductCardSkeleton({ className }) {
  return (
    <div className={cn('flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card', className)}>
      <Skeleton className="aspect-square w-full rounded-none" />
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <SkeletonLines className="text-sm leading-snug" widths={['90%', '55%']} />
        <div className="mt-auto flex items-end justify-between gap-2 pt-1.5">
          <div className="flex min-h-10 flex-1 flex-col justify-end">
            <SkeletonLines className="text-xs" widths={['4em']} />
            <SkeletonLines className="text-base leading-tight" widths={['4em']} />
          </div>
          <Skeleton className="size-9 shrink-0 rounded-full" />
        </div>
      </div>
    </div>
  );
}
