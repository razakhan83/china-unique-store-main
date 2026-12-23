'use client';

import { useEffect, useState } from 'react';
import { ShoppingBag, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useCartActions, useCartItems, useCartUi } from '@/features/cart/providers/CartContext';
import { cn } from '@/lib/utils';

const badgeClass =
  'absolute -right-1 -top-1 inline-flex size-5 items-center justify-center rounded-full bg-primary text-xs font-bold leading-none text-primary-foreground tabular-nums';

function CartBadge({ isBumping }) {
  const { cartCount, isInitialized } = useCartItems();

  if (!isInitialized) {
    return (
      <span className={badgeClass}>
        <span className="h-2.5 w-2.5 rounded-full bg-white/70" />
      </span>
    );
  }
  if (cartCount === 0) return null;

  return (
    <span className={cn(badgeClass, 'transition-transform duration-200', isBumping && 'scale-125')}>{cartCount}</span>
  );
}

export default function NavbarCartButton({ className }) {
  const { isCartOpen } = useCartUi();
  const { openCart, setIsCartOpen } = useCartActions();
  const [isBumping, setIsBumping] = useState(false);

  useEffect(() => {
    let timer = null;
    function handleCartLanded() {
      setIsBumping(true);
      clearTimeout(timer);
      timer = setTimeout(() => setIsBumping(false), 380);
    }

    window.addEventListener('cart-item-landed', handleCartLanded);
    return () => {
      window.removeEventListener('cart-item-landed', handleCartLanded);
      clearTimeout(timer);
    };
  }, []);

  return (
    <Button
      id="nav-cart-button"
      data-cart-target="true"
      type="button"
      variant="ghost"
      size="icon-lg"
      onClick={() => (isCartOpen ? setIsCartOpen(false) : openCart())}
      className={cn(
        'nav-cart-button overflow-visible rounded-full transition-transform duration-300',
        className,
        isBumping && 'animate-cart-bump',
        'hover:!bg-primary/10 hover:!text-primary hover:!border-primary/20',
      )}
      aria-label={isCartOpen ? 'Close cart' : 'Open cart'}
      title="Cart"
    >
      <span className="relative flex size-5 md:size-[1.65rem] items-center justify-center">
        <ShoppingBag strokeWidth={1.5} className={cn('absolute inset-0 size-full transition-[opacity,transform] duration-200', isCartOpen ? 'opacity-0 scale-50 rotate-90' : 'opacity-100 scale-100 rotate-0')} />
        <X strokeWidth={1.5} className={cn('absolute inset-0 size-full transition-[opacity,transform] duration-200', isCartOpen ? 'opacity-100 scale-100 rotate-0' : 'opacity-0 scale-50 -rotate-90')} />
      </span>
      <CartBadge isBumping={isBumping} />
    </Button>
  );
}
