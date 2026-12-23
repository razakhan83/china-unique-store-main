'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BellRing, ShoppingCart } from 'lucide-react';

import { Spinner } from '@/components/ui/spinner';
import { useCartActions } from '@/features/cart/providers/CartContext';
import { CLOUDINARY_IMAGE_PRESETS, optimizeCloudinaryUrl } from '@/lib/cloudinaryImage';
import { flyToCart } from '@/features/cart/cart-fly-animation';
import { cn } from '@/lib/utils';

// Long enough for the spinner to be seen, and it blocks accidental double taps.
const BUSY_MS = 300;

export default function ProductCardAddToCartButton({ product, isOutOfStock = false }) {
  const router = useRouter();
  const { addToCart } = useCartActions() || {};
  const [isBusy, setIsBusy] = useState(false);

  if (isOutOfStock) {
    return (
      <button
        type="button"
        onClick={() => router.push(`/products/${product.slug || product._id || product.id}`)}
        className="inline-flex shrink-0 size-8 sm:size-10 items-center justify-center rounded-full bg-muted text-foreground/80 outline-none transition-[background-color,color] duration-200 ease-out hover:bg-border hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 shadow-sm"
        aria-label="Notify Me"
        title="Notify Me When In Stock"
      >
        <BellRing className="size-4 sm:size-5" />
      </button>
    );
  }

  async function handleAddToCart(event) {
    // The search overlay closes when a card inside it is clicked. Adding to the cart must not.
    event.stopPropagation();
    if (isBusy || !addToCart) return;

    const imageUrl = product.Images?.[0]?.url;
    flyToCart({
      sourceEl: event.currentTarget,
      imageSrc: imageUrl ? optimizeCloudinaryUrl(imageUrl, CLOUDINARY_IMAGE_PRESETS.cartItem) : '',
    });

    setIsBusy(true);
    window.setTimeout(() => setIsBusy(false), BUSY_MS);
    await addToCart(product);
  }

  return (
    <button
      type="button"
      disabled={isBusy}
      onClick={handleAddToCart}
      aria-busy={isBusy}
      className={cn(
        'inline-flex shrink-0 size-8 sm:size-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 outline-none transition-[background-color,color] duration-200 ease-out hover:bg-emerald-200 hover:text-emerald-800 focus-visible:ring-2 focus-visible:ring-ring/50',
        isBusy && 'pointer-events-none opacity-60'
      )}
      aria-label="Add to cart"
    >
      {isBusy ? <Spinner className="size-4 sm:size-5" /> : <ShoppingCart className="size-4 sm:size-5" />}
    </button>
  );
}
