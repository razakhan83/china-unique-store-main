import { Suspense } from 'react';
import { Orders, OrdersSkeleton } from '@/features/order/components/Orders';

export const metadata = {
  title: 'My Orders',
  robots: { index: false, follow: false },
};

export default function OrdersPage() {
  return (
    <Suspense fallback={<OrdersSkeleton />}>
      <div className="store-fade">
        <Orders />
      </div>
    </Suspense>
  );
}
