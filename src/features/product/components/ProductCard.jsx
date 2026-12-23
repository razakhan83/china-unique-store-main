"use client";

import { memo } from "react";
import Image from "next/image";
import Link from '@/components/IntentLink';
import { Badge } from "@/components/ui/badge";
import { Skeleton, SkeletonLines } from "@/components/ui/skeleton";
import { ShoppingCart, Star, Truck } from "lucide-react";
import { cn } from "@/lib/utils";
import ProductCardAddToCartButton from "@/features/product/components/ProductCardAddToCartButton";
import ProductWishlistButton from "@/features/product/components/ProductWishlistButton";
import { CLOUDINARY_IMAGE_PRESETS, optimizeCloudinaryUrl } from "@/lib/cloudinaryImage";
import { normalizeProductImages } from "@/features/product/product-images";
import { getProductTagById } from "@/features/product/product-labels";
import FlashSaleTimer, { FlashSaleCardBadge, FlashSaleCardPrice } from "@/features/product/components/FlashSaleTimer";
import { formatPrice, getSellingPrice, getComparePrice } from "@/features/product/product-pricing";

const ProductCard = memo(function ProductCard({ product, className = "", imageBg, isPreviewMode = false, priority = false, eager = priority, onNavigate }) {
  const resolvedBg = imageBg || '#f4f4f5';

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

  const primaryTag = product.primaryTag ? getProductTagById(product.primaryTag) : null;

  return (
    <div
      data-slot="card"
      className={cn(
        "@container product-card-surface group relative flex flex-col h-full gap-0 overflow-hidden rounded-xl border-none ring-0 bg-card py-0 text-sm text-card-foreground shadow-none [@media(hover:hover)]:hover:-translate-y-0.5 transition-transform duration-150 ease-out active:scale-[0.99]",
        className
      )}
      draggable={false}
    >
      <div className="relative">
        <div className="pointer-events-none absolute left-2.5 top-2.5 z-10 flex flex-col items-start gap-1.5">
          {isFlashSale ? (
            <FlashSaleCardBadge percentage={product.discountPercentage} endsAt={product.discountEndsAt} />
          ) : hasDiscount ? (
            <Badge className="pointer-events-auto rounded bg-red-600 text-white px-2 py-0.5 text-[11px] sm:text-[11px] font-bold tracking-wide shadow-sm border-none">
              {product.discountPercentage}% OFF
            </Badge>
          ) : (
            <>
              {ratingLabel ? (
                <Badge className="pointer-events-auto rounded-full border border-border bg-card px-2.5 py-1 text-[10px] font-semibold text-amber-700 tabular-nums">
                  <Star className="mr-1 size-3.5 fill-current" />
                  {ratingLabel}
                </Badge>
              ) : null}

              {primaryTag && (
                <div 
                  className={cn("pointer-events-auto flex items-center justify-center rounded-full p-1.5 shadow-sm border border-white/20", primaryTag.bgColor, primaryTag.color)}
                  title={primaryTag.label}
                >
                  <primaryTag.icon className="size-4 drop-shadow-sm" />
                </div>
              )}

              {product.isBestSelling && (
                <Badge className="pointer-events-auto rounded-full border border-border bg-secondary px-2.5 py-1 text-[10px] font-semibold text-secondary-foreground uppercase tracking-[0.08em]">
                  Best Seller
                </Badge>
              )}

              {product.isFreeDelivery && primaryTag?.id !== 'free-shipping' && (
                <Badge className="pointer-events-auto rounded border-none bg-emerald-600 dark:bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white tracking-wide shadow-sm flex items-center gap-1">
                  <Truck className="size-3" />
                  Free Delivery
                </Badge>
              )}
            </>
          )}
        </div>

        <ProductWishlistButton product={product} />

        <Link
          href={productHref}
          onNavigate={onNavigate}
          scroll={true}
          aria-label={productName}
          className="relative block aspect-square w-full overflow-hidden rounded-t-[11px]"
          style={{ backgroundColor: resolvedBg }}
          draggable={false}
        >
          {primaryImageSrc ? (
            <>
              <Image
                src={primaryImageSrc}
                alt={productName}
                fill
                draggable={false}
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                fetchPriority={priority ? "high" : "auto"}
                loading={eager ? "eager" : "lazy"}
                decoding="async"
                className={cn(
                  "object-cover transition-transform duration-300 ease-out",
                  "md:group-hover:scale-105",
                  isUnavailable && "scale-[1.01] grayscale-[30%] opacity-75",
                  (secondaryImageSrc && !isUnavailable) && "md:group-hover:opacity-0"
                )}
              />
              {secondaryImageSrc && !isUnavailable && (
                <div className="absolute inset-0 hidden md:block">
                  <Image
                    src={secondaryImageSrc}
                    alt={`${productName} alternate view`}
                    fill
                    draggable={false}
                    sizes="(max-width: 1024px) 33vw, 25vw"
                    loading="lazy"
                    decoding="async"
                    className="object-cover transition-opacity duration-500 ease-out absolute inset-0 opacity-0 md:group-hover:opacity-100 md:group-hover:scale-105"
                  />
                </div>
              )}
            </>
          ) : (
              <div className="flex size-full items-center justify-center" style={{ backgroundColor: resolvedBg }}>
              <ShoppingCart className="size-10 text-muted-foreground/30" />
            </div>
          )}

          {isFlashSale && !isUnavailable ? (
            <div className="pointer-events-none absolute inset-x-0 bottom-2 z-20 flex justify-center px-2">
              <FlashSaleTimer targetDate={product.discountEndsAt} variant="overlay" />
            </div>
          ) : null}

          {isUnavailable && (
            <div className="absolute bottom-2.5 right-2.5 z-20 pointer-events-none">
              <div className="rounded-md border border-destructive/20 bg-destructive/5 text-destructive px-2.5 py-1 text-[11px] font-bold shadow-sm">
                Out of Stock
              </div>
            </div>
          )}
        </Link>
      </div>

      <div
        data-slot="card-content"
        className="flex flex-1 flex-col gap-2 bg-card px-3 pb-3 pt-3 @max-[220px]:p-2.5 @max-[220px]:gap-1.5 sm:p-4"
      >
            <Link
              href={productHref}
              onNavigate={onNavigate}
              scroll={true}
              className="block text-left"
              draggable={false}
            >
              <h3
                className="line-clamp-2 text-xs font-medium leading-[1.3] text-foreground/90 @min-[260px]:text-[13px] sm:text-sm"
                draggable={false}
              >
                {productName}
              </h3>
            </Link>

            <div className="mt-auto flex flex-row items-center justify-between gap-3 pt-3 sm:pt-4">
              {!isPreviewMode && (
                <>
                  {isFlashSale ? (
                    <FlashSaleCardPrice
                      basePrice={productPrice}
                      salePrice={sellingPrice}
                      endsAt={product.discountEndsAt}
                    />
                  ) : (
                  <div className="flex flex-col items-start justify-center gap-1 sm:gap-1.5 flex-1 min-w-0 min-h-[40px]">
                    {sellingPrice > 0 ? (
                      <>
                        <p
                          className="text-sm font-bold leading-none text-foreground tabular-nums @min-[260px]:text-[15px] sm:text-base"
                          draggable={false}
                        >
                          {formatPrice(sellingPrice)}
                        </p>
                        {compareAtPrice ? (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p
                              className="text-[10px] font-normal leading-none text-muted-foreground line-through @min-[260px]:text-[11px] sm:text-[13px]"
                              draggable={false}
                            >
                              {formatPrice(compareAtPrice)}
                            </p>
                            {hasDiscount && (
                              <Badge className="pointer-events-auto w-fit rounded-md bg-red-100 px-1.5 py-0 text-[10px] font-bold text-red-800 tracking-tight border-none shadow-none h-[20px] inline-flex items-center whitespace-nowrap sm:px-2 sm:text-[11px] sm:h-[24px]">
                                {`Save ${formatPrice(compareAtPrice - sellingPrice)}`}
                              </Badge>
                            )}
                          </div>
                        ) : null}
                      </>
                    ) : (
                      <p
                        className="text-xs font-medium leading-none text-muted-foreground"
                        draggable={false}
                      >
                        Price on request
                      </p>
                    )}
                  </div>
                  )}
                  <div className="shrink-0">
                    <ProductCardAddToCartButton product={product} isOutOfStock={isUnavailable} />
                  </div>
                </>
              )}
            </div>
      </div>
    </div>
  );
});

export default ProductCard;

/** Same boxes and text sizes as ProductCard, so the grid keeps its height when products arrive. */
export function ProductCardSkeleton({ className }) {
  return (
    <div className={cn('@container flex h-full flex-col overflow-hidden rounded-xl bg-card', className)}>
      <Skeleton className="aspect-square w-full rounded-none rounded-t-[11px]" />
      <div className="flex flex-1 flex-col gap-2 px-3 pb-3 pt-3 @max-[220px]:gap-1.5 @max-[220px]:p-2.5 sm:p-4">
        <SkeletonLines
          className="text-xs leading-[1.3] @min-[260px]:text-[13px] sm:text-sm sm:leading-[1.3]"
          widths={['90%', '55%']}
        />
        <div className="mt-auto flex items-center justify-between gap-3 pt-3 sm:pt-4">
          <div className="flex min-h-[40px] flex-1 flex-col justify-center gap-1 sm:gap-1.5">
            <SkeletonLines className="text-sm leading-none @min-[260px]:text-[15px] sm:text-base sm:leading-none" widths={['4em']} />
            <SkeletonLines className="text-[10px] leading-none @min-[260px]:text-[11px] sm:text-[13px]" widths={['4em']} />
          </div>
          <Skeleton className="size-8 shrink-0 rounded-full sm:size-10" />
        </div>
      </div>
    </div>
  );
}
