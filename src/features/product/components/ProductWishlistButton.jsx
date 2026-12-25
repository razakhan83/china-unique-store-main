'use client';

import { runTask } from '@/lib/runTask';
import { useState } from 'react';
import { Heart } from 'lucide-react';
import { toast } from 'sonner';

import { buttonVariants } from '@/components/ui/button-variants';
import { useIsWishlisted, useWishlistToggle } from '@/features/product/providers/WishlistContext';
import { cn } from '@/lib/utils';

/** An outline with a filled heart that grows over it. It flips at once; the context rolls it back if saving fails. */
function WishlistHeart({ active, className }) {
  const fillClass = active ? 'scale-100 opacity-100' : 'scale-25 opacity-0';
  return (
    <span className="grid place-items-center" aria-hidden="true">
      <Heart className={cn('col-start-1 row-start-1', className)} />
      <Heart
        className={cn(
          'col-start-1 row-start-1 fill-primary stroke-primary transition-[opacity,scale] duration-200 ease-out-soft',
          fillClass,
          className,
        )}
      />
    </span>
  );
}

export default function ProductWishlistButton({ product, mode = 'grid', className = '' }) {
  const toggleWishlist = useWishlistToggle();
  const active = useIsWishlisted(product);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const productName = product?.Name || product?.name || 'Item';

  async function handleToggle(event) {
    event.preventDefault();
    event.stopPropagation();
    if (isSubmitting) return;

    setIsSubmitting(true);
    return runTask(async () => {
      const nextAction = active ? 'removed from' : 'saved to';
      const result = await toggleWishlist(product);

      if (result?.success) {
        toast.success(`${productName} ${nextAction} wishlist.`);
        return;
      }

      toast.error(`Unable to update wishlist for ${productName} right now.`);
    }, () => {
      toast.error(`Unable to update wishlist for ${productName} right now.`);
    }, () => {
      setIsSubmitting(false);
    });
  }

  if (mode === 'detail') {
    return (
      <button
        type="button"
        role="checkbox"
        aria-checked={active}
        aria-label={`Save ${productName} to wishlist`}
        onClick={handleToggle}
        aria-busy={isSubmitting}
        className={cn(
          buttonVariants({ variant: 'outline' }),
          'cursor-pointer',
          active && 'text-primary',
          className,
        )}
      >
        <WishlistHeart active={active} className="size-5" />
        <span className="hidden sm:inline">{active ? 'Saved' : 'Save'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={active}
      aria-label={`Save ${productName} to wishlist`}
      data-slot="checkbox"
      data-state={active ? 'checked' : 'unchecked'}
      value="on"
      onClick={handleToggle}
      aria-busy={isSubmitting}
      className={cn(
        // 36px, with a 44px tap area around it on phones.
        "absolute right-2 top-2 z-20 flex size-9 cursor-pointer items-center justify-center rounded-full border border-border bg-card/90 outline-none transition-[background-color,color,scale] after:absolute after:-inset-1 after:content-[''] hover:bg-card hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/65 md:after:hidden",
        active ? 'text-primary' : 'text-foreground',
        className,
      )}
    >
      <WishlistHeart active={active} className="size-4.5" />
    </button>
  );
}
