import 'server-only';

import mongooseConnect from '@/lib/mongooseConnect';
import Coupon from '@/models/Coupon';

// Coupon reads for admin pages and API routes. These do not check who is asking:
// call requireAdmin() or check the session first.

/** All coupons, newest first. */
export async function getCoupons() {
  await mongooseConnect();
  return Coupon.find().sort({ createdAt: -1 }).lean();
}

/** One coupon as plain JSON data, or null. Rejects when the id is malformed. */
export async function getCouponById(id) {
  await mongooseConnect();
  const coupon = await Coupon.findById(id);
  return coupon ? JSON.parse(JSON.stringify(coupon)) : null;
}
