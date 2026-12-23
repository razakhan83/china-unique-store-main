'use client';

import dynamic from 'next/dynamic';
import { useEffect } from 'react';

import { useCartUi } from '@/features/cart/providers/CartContext';
import { useIsPageInUse } from '@/hooks/useIsPageInUse';

const loadCartDrawer = () => import('@/features/cart/components/CartDrawer');
const CartDrawer = dynamic(loadCartDrawer, { ssr: false });

/** Prepares the cart drawer once the page is in use, so it opens without a wait. */
export default function StoreDeferredChrome(props) {
  const { isCartOpen } = useCartUi();
  const isPageInUse = useIsPageInUse();

  useEffect(() => {
    const requestIdle = window.requestIdleCallback ?? ((callback) => setTimeout(callback, 500));
    const cancelIdle = window.cancelIdleCallback ?? clearTimeout;
    const id = requestIdle(() => loadCartDrawer());
    return () => cancelIdle(id);
  }, []);

  return isPageInUse || isCartOpen ? <CartDrawer {...props} /> : null;
}
