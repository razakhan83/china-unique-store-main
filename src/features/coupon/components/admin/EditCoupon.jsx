import CouponUnavailable from '@/features/coupon/components/admin/CouponUnavailable';
import EditCouponForm from '@/features/coupon/components/admin/EditCouponForm';
import { getCouponById } from '@/features/coupon/coupon-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function EditCoupon({ id }) {
  await requireAdmin({ permission: 'viewProducts' });
  const coupon = await getCouponById(id).catch((error) => {
    console.error('Error fetching coupon:', error);
    return null;
  });

  return coupon ? <EditCouponForm coupon={coupon} /> : <CouponUnavailable />;
}
