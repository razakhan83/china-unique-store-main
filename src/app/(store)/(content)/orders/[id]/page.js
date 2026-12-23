import { Suspense } from 'react';
import { OrderDetails, OrderDetailsSkeleton } from '@/features/order/components/OrderDetails';

export const metadata = {
  title: 'Order Details',
  description: 'View your order status and invoice.',
  robots: { index: false, follow: false },
};

export default function SingleOrderPage({ params, searchParams }) {
  return (
    <Suspense fallback={<OrderDetailsSkeleton />}>
      <div className="store-fade">
        {Promise.all([params, searchParams]).then(([{ id }, { token }]) => (
          <OrderDetails id={id} token={token} />
        ))}
      </div>
    </Suspense>
  );
}
