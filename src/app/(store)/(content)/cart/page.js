import { Suspense } from 'react';

import { Cart, CartSkeleton } from '@/features/cart/components/Cart';

export const metadata = {
  title: 'Shopping Cart',
  description: 'Review your items, calculate delivery rates, and proceed to checkout.',
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return (
    <main className="min-h-screen bg-background pb-16 pt-6 md:pt-10">
      <div className="store-container">
        <Suspense fallback={<CartSkeleton />}>
          <Cart />
        </Suspense>
      </div>
    </main>
  );
}
