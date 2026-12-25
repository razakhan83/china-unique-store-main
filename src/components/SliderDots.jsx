'use client';

import { useCarousel } from '@/components/ui/carousel';
import { cn } from '@/lib/utils';

// However many slides there are, at most this many dots are drawn.
const MAX_DOTS = 5;

/**
 * Slider position dots. Shows a window of MAX_DOTS around the current slide, with the
 * outer ones smaller to hint that there are more. Each dot sits in a fixed 24x32px tap
 * area (24px is the accessibility minimum), so selecting one never shifts its neighbours.
 */
export default function SliderDots({ count, index, onSelect, label = 'slide', tone = 'default', className }) {
  if (count <= 1) return null;

  const visible = Math.min(count, MAX_DOTS);
  const start = Math.min(Math.max(index - Math.floor(visible / 2), 0), count - visible);
  const light = tone === 'light';

  return (
    <div className={cn('flex items-center justify-center', className)}>
      {Array.from({ length: visible }, (_, offset) => {
        const i = start + offset;
        const active = i === index;
        const hasMore = (offset === 0 && start > 0) || (offset === visible - 1 && start + visible < count);
        return (
          <button
            key={i}
            type="button"
            aria-label={`Go to ${label} ${i + 1} of ${count}`}
            aria-current={active ? 'true' : undefined}
            onClick={() => onSelect(i)}
            className="group pointer-events-auto inline-flex h-8 w-6 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent p-0 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span
              className={cn(
                'pointer-events-none block shrink-0 rounded-full size-2 transition-[background-color,scale] duration-200',
                !active && (hasMore ? 'scale-55' : 'scale-75 group-hover:scale-90'),
                light && 'shadow-[0_0_0_1px_rgb(0_0_0/0.18)]',
                light
                  ? active ? 'bg-white' : 'bg-white/70 group-hover:bg-white/90'
                  : active ? 'bg-primary' : 'bg-foreground/50 group-hover:bg-foreground/70',
              )}
            />
          </button>
        );
      })}
    </div>
  );
}

/** SliderDots wired to the surrounding <Carousel>. `slideCount` is used until it is measured. */
export function CarouselSliderDots({ slideCount, ...props }) {
  const { index, count, goTo } = useCarousel();

  return <SliderDots count={count ?? slideCount} index={index} onSelect={goTo} {...props} />;
}
