'use client';

import { withKeys } from '@/lib/withKeys';
import { CarouselSliderDots } from '@/components/SliderDots';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from '@/components/IntentLink';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  useCarousel,
} from '@/components/ui/carousel';
import { useAutoplayInView } from '@/hooks/useAutoplayInView';

// ─── Arrow Buttons ────────────────────────────────────────────────────────────

function CarouselArrows() {
  const { scrollPrev, scrollNext, canGoToPrev, canGoToNext } = useCarousel();
  return (
    <ProductArrows
      scrollPrev={scrollPrev}
      scrollNext={scrollNext}
      canGoToPrev={canGoToPrev}
      canGoToNext={canGoToNext}
    />
  );
}

export function ProductArrows({ scrollPrev, scrollNext, canGoToPrev = true, canGoToNext = true }) {
  return (
    <div className="hidden md:flex items-center gap-2">
      <button
        type="button"
        className="flex size-9 items-center justify-center rounded-full border border-primary/15 bg-background/80 text-primary shadow-[0_4px_12px_rgba(10,61,46,0.06)] transition-transform hover:scale-105 hover:bg-primary hover:text-primary-foreground disabled:opacity-40 disabled:pointer-events-none"
        disabled={!canGoToPrev}
        onClick={() => scrollPrev()}
        aria-label="Previous slide"
      >
        <ChevronLeft className="size-5" />
      </button>
      <button
        type="button"
        className="flex size-9 items-center justify-center rounded-full border border-primary/15 bg-background/80 text-primary shadow-[0_4px_12px_rgba(10,61,46,0.06)] transition-transform hover:scale-105 hover:bg-primary hover:text-primary-foreground disabled:opacity-40 disabled:pointer-events-none"
        disabled={!canGoToNext}
        onClick={() => scrollNext()}
        aria-label="Next slide"
      >
        <ChevronRight className="size-5" />
      </button>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function CategoryProductSlider({ categoryLabel, children, viewAllHref }) {
  const slides = Array.isArray(children)
    ? children.flat().filter(Boolean)
    : children
    ? [children]
    : [];
  const slideCount = slides.length;
  const isInteractive = slideCount >= 5;

  // All hooks must be before any early return
  const [emblaApi, setEmblaApi] = useState(null);

  const wrapperRef = useRef(null);

  const advance = useCallback(() => {
    if (emblaApi) emblaApi.goToNext();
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
    emblaApi.on('pointerDown', handlePointerInteraction);
    return () => {
      if (typeof emblaApi.off === 'function') {
        emblaApi.off('pointerDown', handlePointerInteraction);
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
        setApi={setEmblaApi}
        opts={{
          align: 'start',
          loop: true,
          watchDrag: true,
          duration: 25,
        }}
        className="w-full"
      >
        <ProductHeader categoryLabel={categoryLabel} viewAllHref={viewAllHref}>
          {isInteractive && <CarouselArrows />}
        </ProductHeader>
        <CarouselContent className="-ml-3 md:-ml-4" viewportClassName="pt-6 pb-6 -mt-6 -mb-6">
          {withKeys(slides, (slide) => slide.key).map(({ item: slide, key }) => (
            <CarouselItem
              key={key}
              className="pl-3 md:pl-4 basis-[50%] md:basis-[33.33%] lg:basis-[28%] xl:basis-[25%]"
            >
              <div className="h-full min-w-0 pb-1">{slide}</div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselSliderDots slideCount={slideCount} label="products page" className="relative z-30 mt-4" />
      </Carousel>
      <ProductFooter viewAllHref={viewAllHref} />
    </div>
  );
}

export function ProductHeader({ categoryLabel, viewAllHref, children }) {
  return (
        <div className="mb-3 md:mb-6 flex items-center justify-between gap-4 md:items-end">
          <div className="min-w-0 flex-1">
            <h2 className="text-xl md:text-2xl leading-tight font-bold tracking-tight text-primary [text-wrap:balance]">
              {categoryLabel}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            {children}
            {viewAllHref ? (
              <Link
                href={viewAllHref}
                className={cn(
                  'inline-flex h-8 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-primary/15 bg-background/80 bg-clip-padding px-3 text-[13px] font-semibold text-primary outline-none select-none shadow-[0_12px_30px_rgba(10,61,46,0.08)] transition-[transform,background-color,color,box-shadow] duration-300 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 hover:bg-primary hover:text-primary-foreground hover:shadow-[0_16px_36px_rgba(10,61,46,0.14)] active:scale-[0.96] md:hidden'
                )}
              >
                View All
                <ArrowRight className="ml-1 size-3.5" />
              </Link>
            ) : null}
          </div>
        </div>

  );
}

export function ProductFooter({ viewAllHref }) {
  if (!viewAllHref) return null;
  return (
        <div className="mt-6 hidden justify-center md:flex">
          <Link
            href={viewAllHref}
            className={cn(
              'inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-primary/15 bg-background/80 bg-clip-padding px-5 text-sm font-semibold text-primary outline-none select-none shadow-[0_12px_30px_rgba(10,61,46,0.08)] transition-[transform,background-color,color,box-shadow] duration-300 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 hover:bg-primary hover:text-primary-foreground hover:shadow-[0_16px_36px_rgba(10,61,46,0.14)] active:scale-[0.96]'
            )}
          >
            View All
            <ArrowRight className="ml-1 size-4" />
          </Link>
        </div>
  );
}
