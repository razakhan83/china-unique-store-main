'use client';

import { useEffect, useState } from 'react';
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
            className="group pointer-events-auto inline-flex h-8 w-6 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent p-0 outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <span
              className={cn(
                'pointer-events-none block shrink-0 rounded-full transition-[background-color,transform] duration-200',
                active ? 'size-2' : 'size-1.5 group-hover:scale-125',
                !active && hasMore && 'scale-75',
                light
                  ? active ? 'bg-white' : 'bg-white/55 group-hover:bg-white/85'
                  : active ? 'bg-primary' : 'bg-foreground/20 group-hover:bg-foreground/40',
              )}
            />
          </button>
        );
      })}
    </div>
  );
}

/** SliderDots wired to the surrounding <Carousel>. */
export function CarouselSliderDots({ slideCount, ...props }) {
  const { api } = useCarousel();
  const [state, setState] = useState({ index: 0, count: slideCount });

  useEffect(() => {
    if (!api) return undefined;
    const sync = () => {
      const snaps = api.scrollSnapList?.() ?? api.snapList?.();
      const count = snaps?.length || slideCount;
      const selected = api.selectedScrollSnap?.() ?? api.selectedSnap?.() ?? 0;
      setState({ count, index: selected % (count || 1) });
    };
    sync();
    api.on('select', sync);
    api.on('reInit', sync);
    return () => {
      api.off('select', sync);
      api.off('reInit', sync);
    };
  }, [api, slideCount]);

  return (
    <SliderDots
      count={state.count}
      index={state.index}
      onSelect={(i) => (api?.scrollTo ? api.scrollTo(i) : api?.goTo?.(i))}
      {...props}
    />
  );
}
