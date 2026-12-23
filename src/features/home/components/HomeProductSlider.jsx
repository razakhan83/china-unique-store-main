'use client';

import { Children, useEffect, useRef, useState } from 'react';
import { preinit } from 'react-dom';
import { ProductArrows, ProductFooter, ProductHeader } from '@/features/category/components/CategoryProductSlider';
import SliderDots from '@/components/SliderDots';
import { useAutoplayInView } from '@/hooks/useAutoplayInView';

export default function HomeProductSlider({ categoryLabel, viewAllHref, children }) {
  // React deduplicates this stylesheet across all home product rows.
  preinit('/home-product-slider.css', { as: 'style', precedence: 'default' });
  const wrapper = useRef(null);
  const track = useRef(null);
  const drag = useRef(null);
  const size = Children.count(children);
  const [{ count, index }, setPosition] = useState({ count: 1, index: 0 });

  useEffect(() => {
    // Modern browsers maintain button and marker state without React updates.
    if (CSS.supports(
      'selector(::scroll-button(right)) and selector(::scroll-marker:target-current) and (scroll-marker-group: after)'
    )) return;
    const el = track.current;
    function sync() {
      const first = el.firstElementChild;
      if (!first?.offsetWidth) return;
      const step = first.getBoundingClientRect().width;
      const end = el.scrollWidth - el.clientWidth;
      // The last snap can be a partial step when the next card peeks into view.
      const last = Math.max(0, Math.ceil((end - 1) / step));
      const current = end - el.scrollLeft <= 1 ? last : Math.round(el.scrollLeft / step);
      const next = Math.max(0, Math.min(current, last));
      setPosition(prev => prev.count === last + 1 && prev.index === next
        ? prev
        : { count: last + 1, index: next });
    }

    const resize = new ResizeObserver(sync);
    resize.observe(el);
    if (el.firstElementChild) resize.observe(el.firstElementChild);
    let timer;
    function debounce() {
      clearTimeout(timer);
      timer = setTimeout(sync, 100);
    }
    if ('onscrollend' in el) el.addEventListener('scrollend', sync);
    else el.addEventListener('scroll', debounce, { passive: true });
    return () => {
      resize.disconnect();
      clearTimeout(timer);
      el.removeEventListener('scrollend', sync);
      el.removeEventListener('scroll', debounce);
    };
  }, [size]);

  function select(target) {
    const el = track.current;
    el.scrollTo({
      left: target * el.firstElementChild.getBoundingClientRect().width,
    });
  }

  const { handlePointerInteraction } = useAutoplayInView({
    containerRef: wrapper,
    enabled: size >= 5,
    onAdvance() {
      if (!wrapper.current.matches(':focus-within') && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const el = track.current;
        if (el.scrollLeft >= el.scrollWidth - el.clientWidth - 1) {
          el.scrollTo({ left: 0, behavior: 'instant' });
        } else {
          el.scrollBy({ left: el.firstElementChild.getBoundingClientRect().width });
        }
      }
    },
  });

  // Touch and trackpad scrolling stay native. Capture a mouse only after a drag.
  function move(event) {
    const start = drag.current;
    if (!start || event.pointerId !== start.id || !event.buttons) return;
    const el = event.currentTarget;
    const delta = start.x - event.clientX;
    if (!start.active) {
      if (Math.abs(delta) < 6) return;
      start.active = true;
      el.setPointerCapture(start.id);
      el.dataset.dragging = '';
    }
    el.scrollLeft = start.left + delta;
  }

  function release(event) {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    delete event.currentTarget.dataset.dragging;
  }

  return (
    <div ref={wrapper} className="relative isolate" onPointerDownCapture={size >= 5 ? handlePointerInteraction : undefined}>
      <ProductHeader categoryLabel={categoryLabel} viewAllHref={viewAllHref}>
        {count > 1 && (
          <ProductArrows
            canGoToPrev={index > 0}
            canGoToNext={index < count - 1}
            scrollPrev={() => select(index - 1)}
            scrollNext={() => select(index + 1)}
          />
        )}
      </ProductHeader>
      <div
        ref={track}
        role="region"
        aria-roledescription="carousel"
        aria-label={categoryLabel}
        tabIndex={0}
        className="home-product-track track"
        onPointerDown={(event) => {
          if (event.pointerType === 'mouse' && event.button === 0 && event.currentTarget.scrollWidth > event.currentTarget.clientWidth) {
            drag.current = { id: event.pointerId, x: event.clientX, left: event.currentTarget.scrollLeft };
          }
        }}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onDragStart={(event) => event.preventDefault()}
      >
        {Children.map(children, (child, i) => (
          <div data-marker={`Show products starting at ${i + 1}`} className="min-w-0 shrink-0 basis-1/2 snap-start pb-1 pl-3 md:basis-1/3 md:pl-4 lg:basis-[28%] xl:basis-1/4">
            {child}
          </div>
        ))}
      </div>
      <SliderDots count={count} index={index} onSelect={select} label="products page" className="relative z-30 mt-4" />
      <ProductFooter viewAllHref={viewAllHref} />
    </div>
  );
}
