import { Suspense } from 'react';

import { CreateCoupon, CouponFormSkeleton } from '@/features/coupon/components/admin/CreateCoupon';

export default function CreateCouponPage() {
  return (
    <Suspense fallback={<CouponFormSkeleton />}>
      <CreateCoupon />
    </Suspense>
  );
}
