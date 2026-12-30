import { Suspense } from 'react';
import { Checkout, CheckoutSkeleton } from '@/features/checkout/components/Checkout';

export const metadata = {
  title: 'Checkout',
  description: 'Complete your order at China Unique Store.',
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <div id="checkout-root" className="min-h-screen bg-background pb-24 lg:pb-0">
      <Suspense fallback={<CheckoutSkeleton />}>
        <Checkout />
      </Suspense>
    </div>
  );
}
