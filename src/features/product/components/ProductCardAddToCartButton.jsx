'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BellRing } from 'lucide-react';

import { buttonVariants } from '@/components/ui/button-variants';
import { useCartActions } from '@/features/cart/providers/CartContext';
import CartCheckIcon from '@/features/cart/components/CartCheckIcon';
import { cn } from '@/lib/utils';

// Blocks accidental double taps.
const BUSY_MS = 300;
const ADDED_MS = 1800;

// 36px, with a 44px tap area around it on phones.
const buttonClass =
  "relative cursor-pointer rounded-full after:absolute after:-inset-1 after:content-[''] md:after:hidden";

export default function ProductCardAddToCartButton({ product, isOutOfStock = false }) {
  const router = useRouter();
  const { addToCart } = useCartActions() || {};
  const [isAdded, setIsAdded] = useState(false);
  const lastAddRef = useRef(0);
  const addedTimerRef = useRef(null);

  useEffect(() => () => window.clearTimeout(addedTimerRef.current), []);

  const productName = product.Name || product.name || 'this product';

  if (isOutOfStock) {
    return (
      <button
        type="button"
        onClick={() => router.push(`/products/${product.slug || product._id || product.id}`)}
        className={cn(buttonVariants({ variant: 'outline', size: 'icon-sm' }), buttonClass)}
        aria-label={`Notify me when ${productName} is in stock`}
        title="Notify me when in stock"
      >
        <BellRing aria-hidden="true" />
      </button>
    );
  }

  async function handleAddToCart(event) {
    // The search overlay closes when a card inside it is clicked. Adding to the cart must not.
    event.stopPropagation();
    if (!addToCart || event.timeStamp - lastAddRef.current < BUSY_MS) return;
    lastAddRef.current = event.timeStamp;

    const result = await addToCart(product);
    if (!result?.success) return;
    setIsAdded(true);
    window.clearTimeout(addedTimerRef.current);
    addedTimerRef.current = window.setTimeout(() => setIsAdded(false), ADDED_MS);
  }

  return (
    <button
      type="button"
      onClick={handleAddToCart}
      className={cn(
        buttonVariants({ variant: 'soft', size: 'icon-sm' }),
        buttonClass
      )}
      aria-label={`Add to cart: ${productName}`}
    >
      {/* The circle widens to the left into a pill. Only the clip moves, so nothing around it shifts. */}
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute -inset-y-px -right-px flex items-center rounded-full bg-primary pr-8 pl-2.5 text-xs text-primary-foreground sm:pr-9 sm:pl-3.5 sm:text-sm transition-[clip-path,opacity] ease-morph',
          isAdded
            ? 'opacity-100 duration-300 [clip-path:inset(0_0_0_0_round_999px)]'
            : 'opacity-0 duration-200 [clip-path:inset(0_0_0_calc(100%-2.25rem)_round_999px)]'
        )}
      >
        <span className={cn('transition-[opacity,translate] ease-morph', isAdded ? 'translate-x-0 opacity-100 delay-75 duration-300' : 'translate-x-1 opacity-0 duration-150')}>
          Added
        </span>
      </span>
      <CartCheckIcon isDone={isAdded} className={cn('transition-colors duration-200', isAdded && 'text-primary-foreground')} />
    </button>
  );
}
