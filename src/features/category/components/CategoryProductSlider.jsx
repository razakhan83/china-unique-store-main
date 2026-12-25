'use client';

import { withKeys } from '@/lib/withKeys';
import { CarouselSliderDots } from '@/components/SliderDots';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import SectionHeader from '@/features/home/components/SectionHeader';
import { cn } from '@/lib/utils';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  useCarousel,
} from '@/components/ui/carousel';
import { useAutoplayInView } from '@/hooks/useAutoplayInView';

// 36px, with a 44px tap area around it.
const ARROW_CLASS = 'relative rounded-full after:absolute after:-inset-1';

/** Arrows for the surrounding <Carousel>, greyed out at the ends when it does not loop. */
export function CarouselArrows({ onInteract, ...props }) {
  const { api, scrollPrev, scrollNext, canGoToPrev, canGoToNext } = useCarousel();
  const subscribe = useCallback((onChange) => {
    if (!api) return () => {};
    api.on('select', onChange);
    api.on('reinit', onChange);
    return () => {
      api.off('select', onChange);
      api.off('reinit', onChange);
    };
  }, [api]);
  const hasPrev = useSyncExternalStore(subscribe, () => !api || canGoToPrev(), () => true);
  const hasNext = useSyncExternalStore(subscribe, () => !api || canGoToNext(), () => true);

  return (
    <ProductArrows
      scrollPrev={() => { onInteract?.(); scrollPrev(); }}
      scrollNext={() => { onInteract?.(); scrollNext(); }}
      canGoToPrev={hasPrev}
      canGoToNext={hasNext}
      {...props}
    />
  );
}

export function ProductArrows({
  scrollPrev,
  scrollNext,
  canGoToPrev = true,
  canGoToNext = true,
  itemLabel = 'products',
  className = 'hidden md:flex',
}) {
  return (
    <div className={cn('shrink-0 items-center gap-2', className)}>
      <Button
        variant="outline"
        size="icon-sm"
        className={ARROW_CLASS}
        disabled={!canGoToPrev}
        onClick={() => scrollPrev()}
        aria-label={`Previous ${itemLabel}`}
      >
        <ChevronLeft aria-hidden="true" />
      </Button>
      <Button
        variant="outline"
        size="icon-sm"
        className={ARROW_CLASS}
        disabled={!canGoToNext}
        onClick={() => scrollNext()}
        aria-label={`Next ${itemLabel}`}
      >
        <ChevronRight aria-hidden="true" />
      </Button>
    </div>
  );
}

export default function CategoryProductSlider({ categoryLabel, children, viewAllHref }) {
  const slides = Array.isArray(children)
    ? children.flat().filter(Boolean)
    : children
    ? [children]
    : [];
  const slideCount = slides.length;
  const isInteractive = slideCount >= 6;

  // All hooks must be before any early return
  const [emblaApi, setEmblaApi] = useState(null);

  const wrapperRef = useRef(null);

  const advance = useCallback(() => {
    if (!emblaApi || wrapperRef.current?.querySelector(':focus-visible')) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    emblaApi.goToNext();
  }, [emblaApi]);

  const { handlePointerInteraction } = useAutoplayInView({
    containerRef: wrapperRef,
    onAdvance: advance,
    intervalMs: 8000,
    idleResumeMs: 10000,
    enabled: Boolean(emblaApi && isInteractive),
    pauseOnHover: true,
  });

  useEffect(() => {
    if (!emblaApi) return;
    emblaApi.on('pointerdown', handlePointerInteraction);
    return () => {
      if (typeof emblaApi.off === 'function') {
        emblaApi.off('pointerdown', handlePointerInteraction);
      }
    };
  }, [emblaApi, handlePointerInteraction]);

  // Early return AFTER all hooks
  if (slideCount === 0) return null;

  return (
    <div
      className="w-full"
      ref={wrapperRef}
      style={{ isolation: 'isolate' }}
    >
      <Carousel
        lazy
        aria-label={categoryLabel || undefined}
        setApi={setEmblaApi}
        opts={{
          align: 'start',
          loop: true,
          watchDrag: true,
          duration: 25,
        }}
        className="w-full"
      >
        <SectionHeader title={categoryLabel} viewAllHref={viewAllHref}>
          {isInteractive && <CarouselArrows onInteract={handlePointerInteraction} />}
        </SectionHeader>
        <CarouselContent className="-ml-3 md:-ml-4" viewportClassName="pt-6 pb-6 -mt-6 -mb-6">
          {withKeys(slides, (slide) => slide.key).map(({ item: slide, key }) => (
            <CarouselItem
              key={key}
              className="pl-3 md:pl-4 basis-1/2 md:basis-1/3 lg:basis-1/4 xl:basis-1/5"
            >
              <div className="h-full min-w-0">{slide}</div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselSliderDots slideCount={slideCount} label="products page" className="mt-3 md:hidden" />
      </Carousel>
    </div>
  );
}
