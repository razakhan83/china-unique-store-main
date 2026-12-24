import { Suspense } from 'react';

import { Cart, CartSkeleton } from '@/features/cart/components/Cart';

export const metadata = {
  title: 'Shopping Cart',
  description: 'Review your items, calculate delivery rates, and proceed to checkout.',
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return (
    <main className="min-h-screen bg-background pb-16 pt-6 sm:pt-8">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Suspense fallback={<CartSkeleton />}>
          <Cart />
        </Suspense>
      </div>
    </main>
  );
}
