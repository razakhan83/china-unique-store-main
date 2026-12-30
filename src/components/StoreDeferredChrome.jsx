'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

import { useCartUi } from '@/features/cart/providers/CartContext';

const loadCartDrawer = () => import('@/features/cart/components/CartDrawer');
const CartDrawer = dynamic(loadCartDrawer, { ssr: false });

/** Preloads the cart drawer chunk on idle, and only mounts it once opened. */
export default function StoreDeferredChrome(props) {
  const { isCartOpen } = useCartUi();
  const [hasOpened, setHasOpened] = useState(false);

  if (isCartOpen && !hasOpened) setHasOpened(true);

  useEffect(() => {
    const requestIdle = window.requestIdleCallback ?? ((callback) => setTimeout(callback, 500));
    const cancelIdle = window.cancelIdleCallback ?? clearTimeout;
    const id = requestIdle(() => loadCartDrawer());
    return () => cancelIdle(id);
  }, []);

  return hasOpened || isCartOpen ? <CartDrawer {...props} /> : null;
}
