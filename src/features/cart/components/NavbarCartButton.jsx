'use client';

import { ShoppingBag, X } from 'lucide-react';

import CountBadge from '@/components/CountBadge';
import { Button } from '@/components/ui/button';
import { useCartActions, useCartItems, useCartUi } from '@/features/cart/providers/CartContext';
import { cn } from '@/lib/utils';

const badgeClass = 'absolute right-0 top-0';

function CartBadge() {
  const { cartCount, isInitialized } = useCartItems();

  if (!isInitialized) {
    return (
      <span className={cn(badgeClass, 'grid size-5 place-items-center rounded-full bg-primary')}>
        <span className="size-2 rounded-full bg-primary-muted" />
      </span>
    );
  }

  return <CountBadge count={cartCount} className={badgeClass} />;
}

export default function NavbarCartButton({ className }) {
  const { isCartOpen } = useCartUi();
  const { openCart, setIsCartOpen } = useCartActions();

  return (
    <Button
      id="nav-cart-button"
      type="button"
      variant="ghost"
      size="icon"
      onClick={() => (isCartOpen ? setIsCartOpen(false) : openCart())}
      className={cn('nav-cart-button', className)}
      aria-label={isCartOpen ? 'Close cart' : 'Open cart'}
      title="Cart"
    >
      <span className="relative size-6">
        <ShoppingBag className={cn('absolute inset-0 size-full transition-[opacity,scale,rotate] duration-200', isCartOpen ? 'opacity-0 scale-50 rotate-90' : 'opacity-100 scale-100 rotate-0')} />
        <X className={cn('absolute inset-0 size-full transition-[opacity,scale,rotate] duration-200', isCartOpen ? 'opacity-100 scale-100 rotate-0' : 'opacity-0 scale-50 -rotate-90')} />
      </span>
      <CartBadge />
    </Button>
  );
}
