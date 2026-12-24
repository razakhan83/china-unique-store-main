import { Suspense } from 'react';

import { CouponFormSkeleton, EditCoupon } from '@/features/coupon/components/admin/CouponEditor';

export default function EditCouponPage({ params }) {
  return (
    <Suspense fallback={<CouponFormSkeleton />}>
      {params.then(({ id }) => (
        <EditCoupon id={id} />
      ))}
    </Suspense>
  );
}
