'use server';

import mongooseConnect from '@/lib/mongooseConnect';
import { normalizeEmail } from '@/lib/admin';
import { validateCouponLogic } from '@/lib/couponValidation';

// ---------------------------------------------------------------------------
// Exported Server Actions
// ---------------------------------------------------------------------------

export async function validateCouponAction(code, subtotal, customerEmail, customerPhone) {
  try {
    await mongooseConnect();
    const result = await validateCouponLogic(
      code,
      subtotal,
      normalizeEmail(customerEmail || ''),
      String(customerPhone || '').trim()
    );

    if (!result.success) {
      return result;
    }

    return {
      success: true,
      coupon: {
        code: result.coupon.code,
        discountType: result.coupon.discountType,
        discountValue: result.coupon.discountValue,
        minOrderAmount: result.coupon.minOrderAmount,
      }
    };
  } catch (error) {
    console.error('validateCouponAction failed:', error);
    return {
      success: false,
      message: 'Unable to validate coupon right now.',
    };
  }
}
