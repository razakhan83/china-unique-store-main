'use client';
import { withKeys } from '@/lib/withKeys';
import SliderDots from '@/components/SliderDots';
import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, ImageIcon, Maximize2 } from 'lucide-react';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Carousel, CarouselContent, CarouselItem } from '@/components/ui/carousel';
import { Badge } from '@/components/ui/badge';
import { CLOUDINARY_IMAGE_PRESETS, optimizeCloudinaryUrl } from '@/lib/cloudinaryImage';
import { normalizeProductImage } from '@/features/product/product-images';
import { getProductTagById } from '@/features/product/product-labels';
import ProductWishlistButton from '@/features/product/components/ProductWishlistButton';
import { useFlashSaleActive } from '@/features/product/components/FlashSaleTimer';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const photoButtonClass = 'absolute rounded-full bg-card/90 hover:bg-card hover:text-primary';

export default function ProductGallery({ images, product }) {
  const flashLive = useFlashSaleActive(product?.discountType === 'time-based' ? product.discountEndsAt : null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [mainApi, setMainApi] = useState();
  const [thumbsApi, setThumbsApi] = useState();
  const normalizedImages = useMemo(
    () => (Array.isArray(images) ? images.map(normalizeProductImage).filter(Boolean) : []),
    [images]
  );
  const hasMultipleImages = normalizedImages.length > 1;
  const mainOptions = useMemo(
    () => ({
      active: hasMultipleImages,
      align: 'start',
      focus: false,
      loop: hasMultipleImages,
      slideChanges: false,
      slidesToScroll: 1,
    }),
    [hasMultipleImages]
  );
  const mainSsr = useMemo(
    () =>
      hasMultipleImages
        ? {
            slideSizes: Array.from({ length: normalizedImages.length }, () => 100),
          }
        : undefined,
    [hasMultipleImages, normalizedImages.length]
  );
  const thumbsOptions = useMemo(
    () => ({
      active: hasMultipleImages,
      align: 'start',
      containScroll: 'trimSnaps',
      dragFree: true,
      slideChanges: false,
      slidesToScroll: 1,
    }),
    [hasMultipleImages]
  );

  useEffect(() => {
    if (!mainApi) {
      return;
    }

    const syncSelection = () => {
      const nextIndex = mainApi.selectedSnap();
      setSelectedIndex(nextIndex);
      thumbsApi?.goTo(nextIndex);
    };

    syncSelection();
    mainApi.on('select', syncSelection);
    mainApi.on('reinit', syncSelection);

    return () => {
      mainApi.off('select', syncSelection);
      mainApi.off('reinit', syncSelection);
    };
  }, [mainApi, thumbsApi]);

  if (normalizedImages.length === 0) {
    return (
      <div className="relative flex aspect-square w-full items-center justify-center rounded-xl bg-muted text-field-strong">
        <ImageIcon className="size-14" strokeWidth={1.5} aria-hidden="true" />
        <ProductWishlistButton product={product} mode="detail" className={cn(photoButtonClass, 'max-sm:size-11 max-sm:px-0', 'right-3 top-3')} />
      </div>
    );
  }

  const handleThumbnailClick = (index) => {
    mainApi?.goTo(index);
  };

  const showNeighbour = (step) => {
    const count = normalizedImages.length;
    handleThumbnailClick((selectedIndex + step + count) % count);
  };

  const handleFullViewKey = (event) => {
    if (!hasMultipleImages) return;
    if (event.key === 'ArrowLeft') showNeighbour(-1);
    if (event.key === 'ArrowRight') showNeighbour(1);
  };

  const mainTag = product?.primaryTag ? getProductTagById(product.primaryTag) : null;
  const discountOn = product?.discountType === 'time-based'
    ? flashLive
    : Boolean(product?.isDiscounted && product?.discountPercentage > 0);

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="relative aspect-square overflow-hidden rounded-xl border border-border bg-card">
        {discountOn ? (
          <Badge className="absolute left-3 top-3 z-20 border-transparent bg-destructive text-destructive-foreground tabular-nums">
            {product.discountPercentage}% off
          </Badge>
        ) : mainTag ? (
          <Badge variant="outline" className="absolute left-3 top-3 z-20 gap-1.5 text-primary">
            <mainTag.icon className="size-3.5" aria-hidden="true" />
            {mainTag.label}
          </Badge>
        ) : null}

        {product && (
          <ProductWishlistButton product={product} mode="detail" className={cn(photoButtonClass, 'max-sm:size-11 max-sm:px-0', 'right-3 top-3 z-20')} />
        )}

        <Carousel
          setApi={setMainApi}
          opts={mainOptions}
          ssr={mainSsr}
          className="h-full"
        >
          <CarouselContent viewportClassName="h-full" className="ml-0 h-full">
            {withKeys(normalizedImages, (image) => image.url).map(({ item: image, key }, index) => {
              const productName = product?.Name || product?.name || 'Product';
              return (
                <CarouselItem key={key} className="h-full basis-full pl-0">
                  <div className="relative h-full w-full">
                    <Image
                      src={optimizeCloudinaryUrl(image.url, CLOUDINARY_IMAGE_PRESETS.productGalleryMain)}
                      alt={`${productName} - View ${index + 1}`}
                      fill
                      sizes="(min-width: 1440px) 660px, (min-width: 768px) 50vw, 100vw"
                      className="object-contain"
                      preload={index === 0}
                      fetchPriority={index === 0 ? 'high' : 'auto'}
                    />
                  </div>
                </CarouselItem>
              );
            })}
          </CarouselContent>
        </Carousel>

        {hasMultipleImages && (
          <SliderDots
            count={normalizedImages.length}
            index={selectedIndex}
            onSelect={handleThumbnailClick}
            label="image"
            className="pointer-events-none absolute inset-x-0 bottom-1.5 z-10 md:hidden"
          />
        )}

        {/* Full View Button */}
        {normalizedImages.length > 0 && (
          <Dialog>
            <DialogTrigger
              render={<Button variant="outline" size="icon" />}
              className={cn(photoButtonClass, 'bottom-3 right-3 z-20')}
              aria-label="View full size"
              title="View full size"
            >
              <Maximize2 />
            </DialogTrigger>
            <DialogContent
              aria-label={`${product?.Name || product?.name || 'Product'} photos`}
              onKeyDown={handleFullViewKey}
              className="max-w-[100vw] h-[100dvh] max-h-none rounded-none sm:rounded-xl sm:max-w-4xl sm:h-[90vh] overflow-hidden p-0 z-[510] [&>button]:border-border [&>button]:bg-card">
              <div className="relative size-full bg-card">
                <Image
                  src={optimizeCloudinaryUrl(normalizedImages[selectedIndex]?.url || normalizedImages[selectedIndex], CLOUDINARY_IMAGE_PRESETS.productModal)}
                  alt={`${product?.Name || product?.name || 'Product'} - View ${selectedIndex + 1}`}
                  fill
                  sizes="100vw"
                  className="object-contain" 
                  draggable={false} 
                />
                {hasMultipleImages ? (
                  <>
                    <Button variant="outline" size="icon" aria-label="Previous photo" onClick={() => showNeighbour(-1)} className={cn(photoButtonClass, 'left-3 top-1/2 -mt-[22px]')}>
                      <ChevronLeft />
                    </Button>
                    <Button variant="outline" size="icon" aria-label="Next photo" onClick={() => showNeighbour(1)} className={cn(photoButtonClass, 'right-3 top-1/2 -mt-[22px]')}>
                      <ChevronRight />
                    </Button>
                    <p role="status" className="absolute bottom-[calc(env(safe-area-inset-bottom)+1rem)] left-1/2 -translate-x-1/2 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold tabular-nums text-foreground">
                      <span className="sr-only">Photo </span>{selectedIndex + 1} / {normalizedImages.length}
                    </p>
                  </>
                ) : null}
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {hasMultipleImages ? (
        <Carousel
          setApi={setThumbsApi}
          opts={thumbsOptions}
          className="hidden w-full md:block"
        >
          <CarouselContent className="-ml-3">
            {withKeys(normalizedImages, (image) => image.url).map(({ item: image, key }, index) => (
              <CarouselItem
                key={key}
                className="basis-1/5 pl-3"
              >
                <button
                  type="button"
                  onClick={() => handleThumbnailClick(index)}
                  aria-label={`Show product image ${index + 1}`}
                  aria-pressed={index === selectedIndex}
                  className={`relative block aspect-square w-full min-w-0 cursor-pointer overflow-hidden rounded-lg border-2 bg-card outline-none transition-[opacity,border-color] focus-visible:ring-3 focus-visible:ring-ring/65 focus-visible:ring-inset ${
                    index === selectedIndex
                      ? 'border-primary'
                      : 'border-border hover:border-field-strong'
                  }`}
                >
                  <Image
                    src={optimizeCloudinaryUrl(image.url, CLOUDINARY_IMAGE_PRESETS.productGalleryThumb)}
                    alt={`${product?.Name || product?.name || 'Product'} thumbnail ${index + 1}`}
                    fill
                    sizes="130px"
                    className="object-contain"
                  />
                </button>
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>
      ) : null}
    </div>
  );
}
