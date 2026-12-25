'use client';

import * as React from 'react';

import { useAutoplayInView } from '@/hooks/useAutoplayInView';
import { cn } from '@/lib/utils';

const CarouselContext = React.createContext(null);

export function useCarousel() {
  const context = React.useContext(CarouselContext);

  if (!context) {
    throw new Error('useCarousel must be used within a <Carousel />');
  }

  return context;
}

function getStep(track) {
  return track.firstElementChild?.getBoundingClientRect().width || 0;
}

/**
 * A native scroll-snap strip. The browser moves it off the main thread, so swipes stay smooth while
 * the page is busy and work before React starts. State only changes once the strip comes to rest.
 *
 * `autoplay` moves one slide at a time while the carousel is on screen and nobody is using it.
 * @param {Record<string, any>} props
 */
export function Carousel({ autoplay = false, label, className, children, ...props }) {
  const rootRef = React.useRef(null);
  const trackRef = React.useRef(null);
  // `count` is the number of places the strip can stop at, null until it is measured.
  const [{ index, count }, setPosition] = React.useState({ index: 0, count: null });

  const { handlePointerInteraction } = useAutoplayInView({
    containerRef: rootRef,
    enabled: autoplay,
    onAdvance() {
      const track = trackRef.current;
      if (!track || rootRef.current.querySelector(':focus-visible')) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      if (track.scrollLeft >= track.scrollWidth - track.clientWidth - 1) {
        track.scrollTo({ left: 0, behavior: 'instant' });
      } else {
        track.scrollBy({ left: getStep(track) });
      }
    },
  });

  const value = React.useMemo(
    () => ({
      trackRef,
      label,
      index,
      count,
      setPosition,
      goTo(target) {
        const track = trackRef.current;
        if (!track) return;
        track.scrollTo({ left: target * getStep(track) });
        // At once, so quick taps on the arrows add up instead of counting from the slide being left.
        setPosition((previous) => ({ ...previous, index: target }));
      },
    }),
    [label, index, count]
  );

  return (
    <CarouselContext.Provider value={value}>
      <div
        ref={rootRef}
        className={cn('relative', className)}
        onPointerDownCapture={autoplay ? handlePointerInteraction : undefined}
        {...props}
      >
        {children}
      </div>
    </CarouselContext.Provider>
  );
}

/** @param {Record<string, any>} props */
export function CarouselContent({ className, children, ...props }) {
  const { trackRef, label, setPosition } = useCarousel();
  const dragRef = React.useRef(null);
  const size = React.Children.count(children);

  React.useEffect(() => {
    const track = trackRef.current;

    function sync() {
      if (!dragRef.current) delete track.dataset.dragging;
      const step = getStep(track);
      if (!step) return;

      const end = track.scrollWidth - track.clientWidth;
      // The last stop can be less than a full step away when the next slide peeks into view.
      const last = Math.max(0, Math.ceil((end - 1) / step));
      const current = end - track.scrollLeft <= 1 ? last : Math.round(track.scrollLeft / step);
      const index = Math.max(0, Math.min(current, last));
      setPosition((previous) =>
        previous.index === index && previous.count === last + 1 ? previous : { index, count: last + 1 }
      );
    }

    const observer = new ResizeObserver(sync);
    observer.observe(track);

    let timer;
    function syncAfterPause() {
      clearTimeout(timer);
      timer = setTimeout(sync, 100);
    }
    const hasScrollEnd = 'onscrollend' in track;
    if (hasScrollEnd) track.addEventListener('scrollend', sync);
    else track.addEventListener('scroll', syncAfterPause, { passive: true });

    return () => {
      observer.disconnect();
      clearTimeout(timer);
      track.removeEventListener('scrollend', sync);
      track.removeEventListener('scroll', syncAfterPause);
    };
  }, [trackRef, setPosition, size]);

  // Touch and trackpad scrolling stay native. A mouse is captured only once it drags.
  function startDrag(event) {
    const track = event.currentTarget;
    if (event.pointerType !== 'mouse' || event.button !== 0 || track.scrollWidth <= track.clientWidth) return;
    dragRef.current = { id: event.pointerId, x: event.clientX, left: track.scrollLeft, isActive: false };
  }

  function moveDrag(event) {
    const drag = dragRef.current;
    if (!drag || event.pointerId !== drag.id || !event.buttons) return;

    const track = event.currentTarget;
    const distance = drag.x - event.clientX;
    if (!drag.isActive) {
      if (Math.abs(distance) < 6) return;
      drag.isActive = true;
      track.setPointerCapture(drag.id);
      track.dataset.dragging = 'true';
    }
    track.scrollTo({ left: drag.left + distance, behavior: 'instant' });
  }

  function endDrag(event) {
    const drag = dragRef.current;
    if (drag?.id !== event.pointerId) return;
    dragRef.current = null;
    if (!drag.isActive) return;

    // Slide to the next stop in the direction of the drag. Snapping returns when it arrives.
    const track = event.currentTarget;
    const step = getStep(track);
    const position = track.scrollLeft / step;
    const target = track.scrollLeft > drag.left ? Math.ceil(position - 0.2) : Math.floor(position + 0.2);
    const left = Math.max(0, Math.min(target * step, track.scrollWidth - track.clientWidth));
    if (Math.abs(left - track.scrollLeft) < 1) delete track.dataset.dragging;
    else track.scrollTo({ left });
  }

  return (
    <div
      ref={trackRef}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      className={cn(
        'hide-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain motion-safe:scroll-smooth',
        'data-dragging:cursor-grabbing data-dragging:snap-none data-dragging:select-none',
        'focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ring',
        className
      )}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={endDrag}
      onDragStart={(event) => event.preventDefault()}
      {...props}
    >
      {children}
    </div>
  );
}

/** Set its width with a `basis-*` class and the space between slides with left padding. */
export function CarouselItem({ className, ...props }) {
  return (
    <div
      role="group"
      aria-roledescription="slide"
      className={cn('min-w-0 shrink-0 grow-0 basis-full snap-start', className)}
      {...props}
    />
  );
}
