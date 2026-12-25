'use client';

import { CarouselSliderDots } from '@/components/SliderDots';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BadgeCheck, Star } from 'lucide-react';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
} from '@/components/ui/carousel';
import { CarouselArrows } from '@/features/category/components/CategoryProductSlider';
import SectionHeader from '@/features/home/components/SectionHeader';
import { cn } from '@/lib/utils';
import { useAutoplayInView } from '@/hooks/useAutoplayInView';

export default function HomeTestimonialsCarousel({
  reviews = [],
  title = 'Customer reviews',
  description = '',
}) {
  const [emblaApi, setEmblaApi] = useState(null);
  const wrapperRef = useRef(null);

  const reviewCount = Array.isArray(reviews) ? reviews.length : 0;
  const isInteractive = reviewCount > 1;

  const advance = useCallback(() => {
    if (!emblaApi || wrapperRef.current?.querySelector(':focus-visible')) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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
    emblaApi.on('pointerdown', handlePointerInteraction);
    return () => {
      if (typeof emblaApi.off === 'function') {
        emblaApi.off('pointerdown', handlePointerInteraction);
      }
    };
  }, [emblaApi, handlePointerInteraction]);

  if (reviewCount === 0) {
    return null;
  }

  return (
    <section
      ref={wrapperRef}
      className="store-section isolate bg-background"
    >
      <div className="store-container">
        <Carousel
          aria-label={title || 'Customer reviews'}
          setApi={setEmblaApi}
          opts={{
            align: 'start',
            loop: reviewCount > 2,
            watchDrag: true,
            duration: 25,
          }}
          className="flex flex-col"
        >
          <SectionHeader title={title || 'Customer reviews'} description={description}>
            {isInteractive ? <CarouselArrows itemLabel="review" className="flex" onInteract={handlePointerInteraction} /> : null}
          </SectionHeader>

          {/* Review Cards */}
          <CarouselContent className="-ml-3 md:-ml-4" viewportClassName="overflow-hidden">
            {reviews.map((review) => {
              const rating = Math.min(5, Math.max(1, Number(review.rating || 5)));

              return (
                <CarouselItem
                  key={review._id}
                  className="pl-3 basis-[88%] sm:basis-1/2 lg:basis-1/3 md:pl-4"
                >
                  <figure className="flex h-full flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:p-5">
                    <div role="img" className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
                      {Array.from({ length: 5 }).map((_, index) => (
                        <Star
                          key={index}
                          className={cn('size-4', index < rating ? 'fill-rating text-rating' : 'fill-muted text-field')}
                        />
                      ))}
                    </div>
                    <blockquote className="line-clamp-4 text-base text-foreground wrap-anywhere">
                      &ldquo;{review.comment}&rdquo;
                    </blockquote>
                    <figcaption className="mt-auto min-w-0 pt-1 text-sm">
                      <span className="flex flex-wrap items-center gap-x-2">
                        <span className="font-semibold text-foreground">{review.userName || 'Customer'}</span>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                          <BadgeCheck aria-hidden="true" className="size-4 shrink-0" />
                          Verified buyer
                        </span>
                      </span>
                      {review.productName ? (
                        <span className="mt-0.5 block truncate text-xs text-muted-foreground" title={review.productName}>
                          {review.productName}
                        </span>
                      ) : null}
                    </figcaption>
                  </figure>
                </CarouselItem>
              );
            })}
          </CarouselContent>

          {/* Carousel Pagination Dots */}
          <CarouselSliderDots slideCount={reviewCount} label="review" className="mt-3" />
        </Carousel>
      </div>
    </section>
  );
}
