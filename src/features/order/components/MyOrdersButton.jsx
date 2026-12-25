'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Package } from 'lucide-react';
import { useCartActions } from '@/features/cart/providers/CartContext';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function MyOrdersButton({ className, isMobile = false, iconOnly = false }) {
  const { setIsSidebarOpen } = useCartActions() || {};
  const router = useRouter();

  useEffect(() => {
    router.prefetch('/orders');
  }, [router]);

  const handleClick = () => {
    if (typeof setIsSidebarOpen === 'function') {
      setIsSidebarOpen(false);
    }
    router.push('/orders');
  };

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
        <Package data-icon="inline-start" />
        My orders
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
        aria-label="Open my orders"
        title="My Orders"
        className={className}
      >
        <Package className="size-6" />
      </Button>
    );
  }

  return (
    <Button
      variant="ghost"
      onClick={handleClick}
      className={cn('text-muted-foreground', className)}
    >
      <Package data-icon="inline-start" />
      My orders
    </Button>
  );
}
