'use client';

import { useEffect } from 'react';

import { useCartUi } from '@/features/cart/providers/CartContext';

function setNavHidden(isHidden) {
  document.documentElement.setAttribute('data-nav-hidden', String(isHidden));
}

/**
 * Hides the navigation while the shopper scrolls down and shows it again when they scroll up.
 * It only sets `data-nav-hidden` on <html>. The bars react in CSS (`in-data-[nav-hidden=true]:…`),
 * so scrolling never renders any React component.
 */
export default function NavbarAutoHide({ isPanelOpen = false }) {
  const { isCartOpen, isSidebarOpen } = useCartUi();
  const isLocked = isPanelOpen || isCartOpen || isSidebarOpen;

  useEffect(() => {
    let isHidden = false;
    let lastY = window.scrollY;
    let anchorY = lastY;
    let maxScroll = 0;
    let frameId = null;

    function change(nextHidden) {
      anchorY = window.scrollY;
      if (nextHidden === isHidden) return;
      isHidden = nextHidden;
      setNavHidden(isHidden);
    }

    function update() {
      frameId = null;
      const y = window.scrollY;
      const delta = y - lastY;
      const previousY = lastY;
      lastY = y;
      if (Math.abs(delta) < 3) return;

      const distance = y - anchorY;
      const isNearBottom = y >= maxScroll - 20;

      if (y <= 16) change(false);
      else if (isLocked) return;
      else if (!isHidden && distance > 56 && delta > 0 && y > 80 && !isNearBottom) change(true);
      else if (isHidden && distance < -12 && delta < 0 && !isNearBottom) change(false);
      else if (Math.sign(delta) !== Math.sign(distance) && Math.abs(distance) > 6) anchorY = previousY;
    }

    const reveal = () => change(false);
    const onScroll = () => {
      if (frameId === null) frameId = requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(() => {
      maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    });

    setNavHidden(false);
    observer.observe(document.body);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('reveal-navbar', reveal);

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('reveal-navbar', reveal);
      if (frameId !== null) cancelAnimationFrame(frameId);
    };
  }, [isLocked]);

  return null;
}
