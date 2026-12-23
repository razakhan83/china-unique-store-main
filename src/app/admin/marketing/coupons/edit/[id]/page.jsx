import { Suspense } from 'react';

import { CouponFormSkeleton } from '@/features/coupon/components/admin/CreateCoupon';
import { EditCoupon } from '@/features/coupon/components/admin/EditCoupon';

export default function EditCouponPage({ params }) {
  return (
    <Suspense fallback={<CouponFormSkeleton />}>
      {params.then(({ id }) => (
        <EditCoupon id={id} />
      ))}
    </Suspense>
  );
}
