'use client';

import Image from 'next/image';
import Link from 'next/link';

import ProductCard, { ProductCardSkeleton } from '@/features/product/components/ProductCard';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
} from '@/components/ui/empty';
import { useMounted } from '@/hooks/useClientState';
import { useIsWishlistLoading, useWishlistItems } from '@/features/product/providers/WishlistContext';

const GRID_CLASS = 'grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5';

export default function WishlistClient() {
  const mounted = useMounted();
  const items = useWishlistItems();
  const isLoading = useIsWishlistLoading();

  // The saved list is only known in the browser, so the server sends the placeholder.
  if (!mounted || isLoading) {
    return (
      <div className={GRID_CLASS}>
        {[0, 1, 2, 3].map((index) => (
          <ProductCardSkeleton key={index} />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <Empty className="bg-card py-12">
        <EmptyHeader>
          <Image
            src="/undraw_shopping-app_b80f.svg"
            alt=""
            width={180}
            height={144}
            className="mb-2 h-auto w-44"
            preload
          />
          <h2 className="type-title">Your wishlist is empty</h2>
          <EmptyDescription>Tap the heart on any product to save it here.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button render={<Link href="/products" />} nativeButton={false}>
            Browse products
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <div className={GRID_CLASS}>
      {items.map((product) => (
        <ProductCard key={product._id || product.id || product.slug} product={product} />
      ))}
    </div>
  );
}
