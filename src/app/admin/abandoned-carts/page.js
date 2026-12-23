import { Suspense } from 'react';
import { AbandonedCarts, AbandonedCartsSkeleton } from '@/features/cart/components/admin/AbandonedCarts';

export default function AdminAbandonedCartsPage() {
  return (
    <Suspense fallback={<AbandonedCartsSkeleton />}>
      <AbandonedCarts />
    </Suspense>
  );
}
