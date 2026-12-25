'use client';

import { useRouter } from 'next/navigation';
import { Heart } from 'lucide-react';

import { useCartActions } from '@/features/cart/providers/CartContext';
import { useIsWishlistLoading, useWishlistCount } from '@/features/product/providers/WishlistContext';
import CountBadge from '@/components/CountBadge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function MyWishlistButton({ className, isMobile = false, iconOnly = false }) {
  const { setIsSidebarOpen } = useCartActions() || {};
  const wishlistCount = useWishlistCount();
  const isLoading = useIsWishlistLoading();
  const router = useRouter();

  function handleClick() {
    if (typeof setIsSidebarOpen === 'function') {
      setIsSidebarOpen(false);
    }
    router.push('/wishlist');
  }

  if (isMobile) {
    return (
      <Button
        type="button"
        variant="ghost"
        onClick={handleClick}
        className={cn(
          'w-full justify-start font-medium',
          className
        )}
      >
        <Heart data-icon="inline-start" />
        Wishlist
        {isLoading ? null : <CountBadge count={wishlistCount} className="ml-auto" />}
      </Button>
    );
  }

  if (iconOnly) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={handleClick}
        aria-label="Open wishlist"
        title="Wishlist"
        className={cn('relative overflow-visible', className)}
      >
        <Heart className="size-6" />
        {isLoading ? null : <CountBadge count={wishlistCount} className="absolute right-0 top-0" />}
      </Button>
    );
  }

  return (
    <Button
      variant="ghost"
      onClick={handleClick}
      className={cn('text-muted-foreground', className)}
    >
      <Heart data-icon="inline-start" />
      Wishlist
      {isLoading ? null : <CountBadge count={wishlistCount} />}
    </Button>
  );
}
