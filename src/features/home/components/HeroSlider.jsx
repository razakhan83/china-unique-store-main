'use client';

import { withKeys } from '@/lib/withKeys';
import { Button } from '@/components/ui/button';
import SliderDots from '@/components/SliderDots';
import { useCallback, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { optimizeCloudinaryUrl, CLOUDINARY_IMAGE_PRESETS } from '@/lib/cloudinaryImage';
import { useAutoplayInView } from '@/hooks/useAutoplayInView';
import { SITE_NAME } from '@/lib/siteSeo';

const HERO_AUTOPLAY_DELAY_MS = 5000;
const HERO_SWIPE_THRESHOLD_PX = 40;

function extractSlideImages(slide) {
  const desktopAsset = slide?.desktopImage || null;
  const mobileAsset = slide?.mobileImage || null;

  const rawDesktopSrc =
    (typeof desktopAsset === 'string' ? desktopAsset : desktopAsset?.url || desktopAsset?.image?.url) ||
    slide?.pcSrc ||
    slide?.desktopSrc ||
    '';

  const rawMobileSrc =
    (typeof mobileAsset === 'string' ? mobileAsset : mobileAsset?.url || mobileAsset?.image?.url) ||
    slide?.mobileSrc ||
    '';

  const fallbackSrc = rawDesktopSrc || rawMobileSrc || slide?.image || slide?.src || '';

  const desktopSrc = rawDesktopSrc || fallbackSrc;
  const mobileSrc = rawMobileSrc || fallbackSrc;

  return {
    desktopSrc,
    mobileSrc,
  };
}

function SlideFrame({ href, isActive, children }) {
  const targetHref = href || '/products';
  return (
    <Link
      href={targetHref}
      prefetch={false}
      tabIndex={isActive ? 0 : -1}
      aria-hidden={!isActive}
      className="group block h-full w-full cursor-pointer focus-visible:-outline-offset-4"
    >
      {children}
    </Link>
  );
}

function isNearbySlide(index, activeIndex, total, hasInteracted) {
  if (total <= 1) return true;
  if (index === activeIndex) return true;
  if (!hasInteracted) return false;
  if (index === (activeIndex + 1) % total) return true;
  if (index === (activeIndex - 1 + total) % total) return true;
  return false;
}

function HeroSlideImage({ slide, isPriority }) {
  const desktopSrc = slide.images.desktopSrc || slide.images.mobileSrc;
  const mobileSrc = slide.images.mobileSrc || slide.images.desktopSrc;

  const desktopOptimized = optimizeCloudinaryUrl(desktopSrc, CLOUDINARY_IMAGE_PRESETS.heroFull);
  const mobileOptimized = optimizeCloudinaryUrl(mobileSrc, CLOUDINARY_IMAGE_PRESETS.heroMobile);

  return (
    <>
      {isPriority ? (
        <>
          <link
            rel="preload"
            as="image"
            href={mobileOptimized}
            imageSrcSet={mobileOptimized}
            media="(max-width: 767px)"
            fetchPriority="high"
          />
          <link
            rel="preload"
            as="image"
            href={desktopOptimized}
            imageSrcSet={desktopOptimized}
            media="(min-width: 768px)"
            fetchPriority="high"
          />
        </>
      ) : null}
      <picture className="block h-full w-full">
        <source media="(max-width: 767px)" srcSet={mobileOptimized} />
        <source media="(min-width: 768px)" srcSet={desktopOptimized} />
        <img
          src={mobileOptimized}
          alt={slide.alt || 'Promotional Banner'}
          width={540}
          height={320}
          loading={isPriority ? 'eager' : 'lazy'}
          fetchPriority={isPriority ? 'high' : 'auto'}
          decoding={isPriority ? 'sync' : 'async'}
          className="h-full w-full object-cover"
        />
      </picture>
    </>
  );
}

export default function HeroSlider({ slides = [], storeName }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [hasInteracted, setHasInteracted] = useState(false);
  const touchStartXRef = useRef(null);
  const touchStartYRef = useRef(null);

  const resolvedSlides = useMemo(
    () =>
      slides
        .map((slide, index) => ({
          ...slide,
          images: extractSlideImages(slide),
          alt: slide?.alt || slide?.title || `${storeName || SITE_NAME} Promotional Banner ${index + 1}`,
        }))
        .filter((slide) => slide.images.mobileSrc || slide.images.desktopSrc),
    [slides, storeName]
  );

  const safeActiveIndex =
    resolvedSlides.length > 0 ? activeIndex % resolvedSlides.length : 0;

  const goToSlide = useCallback(
    (nextIndex) => {
      if (resolvedSlides.length === 0) return;
      setHasInteracted(true);
      const normalizedIndex =
        ((nextIndex % resolvedSlides.length) + resolvedSlides.length) %
        resolvedSlides.length;
      setActiveIndex(normalizedIndex);
    },
    [resolvedSlides.length]
  );

  const goToNextSlide = useCallback(
    () => goToSlide(safeActiveIndex + 1),
    [goToSlide, safeActiveIndex]
  );

  const goToPrevSlide = useCallback(
    () => goToSlide(safeActiveIndex - 1),
    [goToSlide, safeActiveIndex]
  );

  function handleTouchStart(event) {
    setHasInteracted(true);
    handlePointerInteraction();
    const touch = event.touches?.[0];
    if (!touch) return;
    touchStartXRef.current = touch.clientX;
    touchStartYRef.current = touch.clientY;
  }

  function handleTouchEnd(event) {
    const touch = event.changedTouches?.[0];
    const startX = touchStartXRef.current;
    const startY = touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    if (!touch || startX == null || startY == null) return;
    const deltaX = touch.clientX - startX;
    const deltaY = touch.clientY - startY;
    if (Math.abs(deltaX) < HERO_SWIPE_THRESHOLD_PX || Math.abs(deltaX) <= Math.abs(deltaY)) return;
    if (deltaX < 0) goToNextSlide();
    else goToPrevSlide();
  }

  function handleKeyDown(event) {
    if (resolvedSlides.length < 2) return;
    if (event.key === 'ArrowRight') goToNextSlide();
    else if (event.key === 'ArrowLeft') goToPrevSlide();
  }

  const containerRef = useRef(null);

  const advanceHero = useCallback(() => {
    if (containerRef.current?.querySelector(':focus-visible')) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setHasInteracted(true);
    setActiveIndex((current) => (current + 1) % resolvedSlides.length);
  }, [resolvedSlides.length]);

  const { handlePointerInteraction } = useAutoplayInView({
    containerRef,
    onAdvance: advanceHero,
    intervalMs: HERO_AUTOPLAY_DELAY_MS,
    idleResumeMs: 10000,
    enabled: resolvedSlides.length > 1,
    pauseOnHover: true,
  });

  if (resolvedSlides.length === 0) return null;

  return (
    <section
      ref={containerRef}
      data-testid="hero-main-slider"
      className="relative w-full overflow-hidden bg-muted"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onKeyDown={handleKeyDown}
      aria-roledescription="carousel"
      aria-label="Featured Promotions"
    >
      <span className="sr-only">{storeName || SITE_NAME} — Featured Promotions</span>
      <div className="relative h-[54vh] min-h-[320px] w-full overflow-hidden bg-muted md:h-[460px] lg:h-[560px]">
        {withKeys(resolvedSlides, (slide) => slide.id || slide.images.mobileSrc).map(({ item: slide, key }, index) => {
          const isActive = safeActiveIndex === index;
          return (
            <div
              key={key}
              className={`hero-fade-slide ${isActive ? 'is-active' : ''}`}
              aria-hidden={!isActive}
              // The outgoing slide stays solid underneath, so the background never shows through the fade.
              style={isActive ? undefined : { transition: 'opacity 0s 450ms' }}
            >
              <SlideFrame href={slide.link} isActive={isActive}>
                <div className="relative h-full w-full">
                  {isNearbySlide(index, safeActiveIndex, resolvedSlides.length, hasInteracted) ? (
                    <HeroSlideImage slide={slide} isPriority={index === 0} />
                  ) : null}
                  <span className="sr-only">Buy Now — {slide.alt || 'Shop Featured Collection'}</span>
                </div>
              </SlideFrame>
            </div>
          );
        })}

        {/* Prev/Next arrows — desktop only */}
        {resolvedSlides.length > 1 ? (
          <div className="pointer-events-none absolute inset-y-0 left-0 right-0 z-10 hidden items-center justify-between px-4 md:flex lg:px-6">
            <Button
              variant="inverse"
              size="icon"
              onClick={goToPrevSlide}
              className="hero-slider-control pointer-events-auto rounded-full"
              aria-label="Previous slide"
            >
              <ChevronLeft aria-hidden="true" className="size-5" />
            </Button>
            <Button
              variant="inverse"
              size="icon"
              onClick={goToNextSlide}
              className="hero-slider-control pointer-events-auto rounded-full"
              aria-label="Next slide"
            >
              <ChevronRight aria-hidden="true" className="size-5" />
            </Button>
          </div>
        ) : null}

        {/* Dot indicators */}
        {resolvedSlides.length > 1 ? (
          <div className="absolute inset-x-0 bottom-3 z-10 mx-auto flex w-fit items-center rounded-full bg-foreground/60 px-1.5">
            <SliderDots
              count={resolvedSlides.length}
              index={safeActiveIndex}
              onSelect={goToSlide}
              tone="light"
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
