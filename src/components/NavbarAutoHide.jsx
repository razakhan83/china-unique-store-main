'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

import { useCartUi } from '@/features/cart/providers/CartContext';

const USER_SCROLL_EVENTS = ['wheel', 'touchmove', 'keydown', 'mousedown'];

const NAV_AUTOHIDE_SELECTOR = '.navbar-shell, .products-page-bar, [data-nav-autohide], [data-slot="product-purchase-bar"], [data-sonner-toaster]';

let currentNavHidden = false;

export function isNavCurrentlyHidden() {
  return currentNavHidden;
}

function setNavHidden(isHidden) {
  currentNavHidden = Boolean(isHidden);
  const value = String(currentNavHidden);
  const targets = document.querySelectorAll(NAV_AUTOHIDE_SELECTOR);
  for (const el of targets) {
    el.setAttribute('data-nav-hidden', value);
  }
}

/**
 * Hides the navigation while the shopper scrolls down and shows it again when they scroll up.
 * Sets `data-nav-hidden` directly on the few fixed bars and toaster instead of <html>,
 * avoiding a full-document style recalculation across thousands of nodes.
 */
export default function NavbarAutoHide({ isPanelOpen = false }) {
  const { isCartOpen, isSidebarOpen } = useCartUi();
  const pathname = usePathname();
  const isLocked = isPanelOpen || isCartOpen || isSidebarOpen;

  useEffect(() => {
    let isHidden = false;
    let lastY = window.scrollY;
    let anchorY = lastY;
    let maxScroll = 0;
    let frameId = null;
    // Going back or forward restores the old scroll position. That jump is not the shopper scrolling.
    let hasUserScrolled = false;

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
      if (!hasUserScrolled) {
        anchorY = y;
        return;
      }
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
    const markUserScroll = () => {
      hasUserScrolled = true;
    };
    const onHistoryChange = () => {
      hasUserScrolled = false;
      change(false);
    };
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
    window.addEventListener('popstate', onHistoryChange);
    for (const type of USER_SCROLL_EVENTS) window.addEventListener(type, markUserScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('reveal-navbar', reveal);
      window.removeEventListener('popstate', onHistoryChange);
      for (const type of USER_SCROLL_EVENTS) window.removeEventListener(type, markUserScroll);
      if (frameId !== null) cancelAnimationFrame(frameId);
    };
  }, [isLocked, pathname]);

  return null;
}
