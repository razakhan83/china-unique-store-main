'use client';

import { CarouselSliderDots } from '@/components/SliderDots';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, BadgeCheck, Star } from 'lucide-react';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  useCarousel,
} from '@/components/ui/carousel';
import { cn } from '@/lib/utils';
import { useAutoplayInView } from '@/hooks/useAutoplayInView';

function TestimonialCarouselArrows() {
  const { scrollPrev, scrollNext, canGoToPrev, canGoToNext } = useCarousel();
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className="flex size-9 items-center justify-center rounded-full border border-primary/15 bg-background/80 text-primary shadow-[0_4px_12px_rgba(10,61,46,0.06)] transition-transform hover:scale-105 hover:bg-primary hover:text-primary-foreground disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
        disabled={!canGoToPrev}
        onClick={() => scrollPrev()}
        aria-label="Previous review"
      >
        <ChevronLeft className="size-5" />
      </button>
      <button
        type="button"
        className="flex size-9 items-center justify-center rounded-full border border-primary/15 bg-background/80 text-primary shadow-[0_4px_12px_rgba(10,61,46,0.06)] transition-transform hover:scale-105 hover:bg-primary hover:text-primary-foreground disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
        disabled={!canGoToNext}
        onClick={() => scrollNext()}
        aria-label="Next review"
      >
        <ChevronRight className="size-5" />
      </button>
    </div>
  );
}

export default function HomeTestimonialsCarousel({
  reviews = [],
  title = 'Customer Reviews',
  description = '',
}) {
  const [emblaApi, setEmblaApi] = useState(null);
  const wrapperRef = useRef(null);

  const reviewCount = Array.isArray(reviews) ? reviews.length : 0;
  const isInteractive = reviewCount > 1;

  const advance = useCallback(() => {
    if (!emblaApi) return;
    if (typeof emblaApi.scrollNext === 'function') {
      emblaApi.scrollNext();
    } else if (typeof emblaApi.goToNext === 'function') {
      emblaApi.goToNext();
    }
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

  if (reviewCount === 0) {
    return null;
  }

  return (
    <section
      ref={wrapperRef}
      className="border-t border-border/60 bg-muted/15 py-10 md:py-14"
      style={{ isolation: 'isolate' }}
    >
      <div className="container mx-auto max-w-7xl px-4 sm:px-6">
        <Carousel
          setApi={setEmblaApi}
          opts={{
            align: 'start',
            loop: reviewCount > 2,
            watchDrag: true,
            duration: 25,
          }}
          className="flex flex-col"
        >
          {/* Section Header with Arrows */}
          <div className="mb-6 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl md:text-2xl leading-tight font-bold tracking-tight text-primary [text-wrap:balance]">
                {title || 'Customer Reviews'}
              </h2>
              {description ? (
                <p className="mt-1 text-sm text-muted-foreground">
                  {description}
                </p>
              ) : null}
            </div>

            {isInteractive ? <TestimonialCarouselArrows /> : null}
          </div>

          {/* Review Cards */}
          <CarouselContent className="-ml-3 md:-ml-4" viewportClassName="overflow-hidden">
            {reviews.map((review) => {
              const rating = Math.min(5, Math.max(1, Number(review.rating || 5)));

              return (
                <CarouselItem
                  key={review._id}
                  className="pl-3 basis-[88%] sm:basis-[50%] lg:basis-[33.33%] md:pl-4"
                >
                  <div className="flex h-full flex-col justify-between rounded-xl border border-border bg-card p-4 sm:p-5 shadow-none transition-colors">
                    <div className="flex flex-col gap-2">
                      {/* Top: Customer Name + Verified Buyer Badge */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[15px] font-bold text-foreground">
                          {review.userName || 'Customer'}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-medium text-primary">
                          <BadgeCheck className="size-[18px] shrink-0 fill-primary text-background stroke-[2.2]" />
                          <span>Verified Buyer</span>
                        </span>
                      </div>

                      {/* Rating Stars */}
                      <div
                        role="img"
                        className="flex items-center gap-1 mt-0.5"
                        aria-label={`${rating} out of 5 stars`}
                      >
                        {Array.from({ length: 5 }).map((_, index) => (
                          <Star
                            key={index}
                            className={cn(
                              'size-4',
                              index < rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'fill-muted text-muted-foreground/25'
                            )}
                          />
                        ))}
                      </div>

                      {/* Review Text */}
                      <p className="mt-1 line-clamp-4 text-sm leading-relaxed text-foreground/80">
                        &ldquo;{review.comment}&rdquo;
                      </p>
                    </div>

                    {/* Bottom: Product Name (plain text, no link) */}
                    {review.productName ? (
                      <div className="mt-4 border-t border-border/70 pt-2.5 text-xs text-muted-foreground">
                        <span className="block truncate font-medium" title={review.productName}>
                          {review.productName}
                        </span>
                      </div>
                    ) : null}
                  </div>
                </CarouselItem>
              );
            })}
          </CarouselContent>

          {/* Carousel Pagination Dots */}
          <CarouselSliderDots slideCount={reviewCount} label="review" className="relative z-30 mt-3" />
        </Carousel>
      </div>
    </section>
  );
}
