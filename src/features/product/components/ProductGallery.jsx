'use client';
import { withKeys } from '@/lib/withKeys';
import SliderDots from '@/components/SliderDots';
import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, ImageIcon, Maximize2 } from 'lucide-react';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { CLOUDINARY_IMAGE_PRESETS, optimizeCloudinaryUrl } from '@/lib/cloudinaryImage';
import { normalizeProductImage } from '@/features/product/product-images';
import { getProductTagById } from '@/features/product/product-labels';
import ProductWishlistButton from '@/features/product/components/ProductWishlistButton';
import { useFlashSaleActive } from '@/features/product/components/FlashSaleTimer';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const photoButtonClass = 'absolute rounded-full bg-card/90 hover:bg-card hover:text-primary';

/** Scrolls inside the strip only, never the page. */
function scrollStripTo(strip, left, smooth) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  strip.scrollTo({ left, behavior: smooth && !reduceMotion ? 'smooth' : 'instant' });
}

/**
 * The photos are a native scroll-snap strip, not a JavaScript carousel: the browser moves them off
 * the main thread, so a swipe stays smooth while the page is busy and works before React starts.
 */
export default function ProductGallery({ images, product }) {
  const flashLive = useFlashSaleActive(product?.discountType === 'time-based' ? product.discountEndsAt : null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isFirstPhotoLoaded, setIsFirstPhotoLoaded] = useState(false);
  const photosRef = useRef(null);
  const thumbsRef = useRef(null);
  const normalizedImages = useMemo(
    () => (Array.isArray(images) ? images.map(normalizeProductImage).filter(Boolean) : []),
    [images]
  );
  const hasMultipleImages = normalizedImages.length > 1;

  // The photo that fills most of the frame is the selected one. No work runs while it moves.
  useEffect(() => {
    const strip = photosRef.current;
    if (!strip || !hasMultipleImages) return undefined;

    const slides = [...strip.children];
    const observer = new IntersectionObserver(
      (entries) => {
        const shown = entries.find((entry) => entry.intersectionRatio >= 0.6);
        if (shown) setSelectedIndex(slides.indexOf(shown.target));
      },
      { root: strip, threshold: 0.6 }
    );
    slides.forEach((slide) => observer.observe(slide));
    return () => observer.disconnect();
  }, [hasMultipleImages, normalizedImages]);

  // Keeps the selected thumbnail in view.
  useEffect(() => {
    const strip = thumbsRef.current;
    const thumb = strip?.children[selectedIndex];
    if (!thumb) return;

    const start = thumb.offsetLeft;
    const end = start + thumb.offsetWidth;
    if (start < strip.scrollLeft) scrollStripTo(strip, start, true);
    else if (end > strip.scrollLeft + strip.clientWidth) scrollStripTo(strip, end - strip.clientWidth, true);
  }, [selectedIndex]);

  if (normalizedImages.length === 0) {
    return (
      <div className="relative flex aspect-square w-full items-center justify-center rounded-xl bg-muted text-field-strong">
        <ImageIcon className="size-14" strokeWidth={1.5} aria-hidden="true" />
        <ProductWishlistButton product={product} mode="detail" className={cn(photoButtonClass, 'max-sm:size-11 max-sm:px-0', 'right-3 top-3')} />
      </div>
    );
  }

  const handleThumbnailClick = (index) => {
    const strip = photosRef.current;
    if (!strip) return;
    // Only a neighbour slides in. Further photos switch at once instead of running past the others.
    scrollStripTo(strip, index * strip.clientWidth, Math.abs(index - selectedIndex) === 1);
    setSelectedIndex(index);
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

        <div
          ref={photosRef}
          role="region"
          aria-roledescription="carousel"
          aria-label="Product photos"
          tabIndex={hasMultipleImages ? 0 : undefined}
          className="hide-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain rounded-[inherit] focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ring"
        >
          {withKeys(normalizedImages, (image) => image.url).map(({ item: image, key }, index) => {
            const productName = product?.Name || product?.name || 'Product';
            return (
              <div key={key} role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${normalizedImages.length}`} className="relative h-full w-full shrink-0 snap-start snap-always">
                <Image
                  src={optimizeCloudinaryUrl(image.url, CLOUDINARY_IMAGE_PRESETS.productGalleryMain)}
                  alt={`${productName} - View ${index + 1}`}
                  fill
                  sizes="(min-width: 1440px) 660px, (min-width: 768px) 50vw, 100vw"
                  className="object-contain"
                  preload={index === 0}
                  fetchPriority={index === 0 ? 'high' : 'auto'}
                  // The next photos load ahead of the swipe, once the first one is in.
                  loading={index > 0 ? (isFirstPhotoLoaded && index <= selectedIndex + 2 ? 'eager' : 'lazy') : undefined}
                  onLoad={index === 0 ? () => setIsFirstPhotoLoaded(true) : undefined}
                  draggable={false}
                />
              </div>
            );
          })}
        </div>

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
        <div ref={thumbsRef} className="hide-scrollbar relative hidden w-full gap-3 overflow-x-auto overscroll-x-contain md:flex">
          {withKeys(normalizedImages, (image) => image.url).map(({ item: image, key }, index) => (
            <div key={key} className="w-[calc((100%-3rem)/5)] shrink-0">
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
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
