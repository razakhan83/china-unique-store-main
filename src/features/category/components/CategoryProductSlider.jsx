'use client';

import { withKeys } from '@/lib/withKeys';
import { CarouselSliderDots } from '@/components/SliderDots';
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

// 36px, with a 44px tap area around it.
const ARROW_CLASS = 'relative rounded-full after:absolute after:-inset-1';

// Five fit side by side on a wide screen, so fewer than six have nowhere to go there.
const AUTOPLAY_MIN_PRODUCTS = 6;

/** Arrows for the surrounding <Carousel>, greyed out at the ends. */
export function CarouselArrows(props) {
  const { index, count, goTo } = useCarousel();
  if (count === 1) return null;

  return (
    <ProductArrows
      scrollPrev={() => goTo(index - 1)}
      scrollNext={() => goTo(index + 1)}
      canGoToPrev={index > 0}
      canGoToNext={count === null || index < count - 1}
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
  if (slideCount === 0) return null;

  return (
    <Carousel label={categoryLabel || undefined} autoplay={slideCount >= AUTOPLAY_MIN_PRODUCTS} className="isolate w-full">
      <SectionHeader title={categoryLabel} viewAllHref={viewAllHref}>
        {slideCount > 3 && <CarouselArrows />}
      </SectionHeader>
      <CarouselContent className="-my-6 -ml-3 py-6 md:-ml-4">
        {withKeys(slides, (slide) => slide.key).map(({ item: slide, key }, index) => (
          <CarouselItem
            key={key}
            aria-label={`${index + 1} of ${slideCount}`}
            className="pl-3 md:pl-4 basis-1/2 md:basis-1/3 lg:basis-1/4 xl:basis-1/5"
          >
            <div className="h-full min-w-0">{slide}</div>
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselSliderDots slideCount={slideCount} label="products page" className="mt-3 md:hidden" />
    </Carousel>
  );
}
