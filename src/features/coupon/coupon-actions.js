'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { getServerSession } from 'next-auth';

import { actionFailure } from '@/lib/actionFailure';
import mongooseConnect from '@/lib/mongooseConnect';
import { checkRateLimit } from '@/lib/rateLimit';
import Coupon from '@/models/Coupon';
import { authOptions } from '@/features/user/user-auth';
import { hasPermission } from '@/features/user/user-permissions';
import { normalizeEmail } from '@/features/user/user-admin-emails';
import { couponSchema, validateCouponLogic } from '@/features/coupon/coupon-validation';

/** The refusal to return when this visitor may not change coupons, otherwise null. */
async function refuseCouponChange() {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, 'editProducts')) {
    return { success: false, error: 'Unauthorized' };
  }
  if (session?.user?.isDemo) {
    return { success: false, error: 'Demo Mode: Actions are disabled. You have read-only access.' };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Exported Server Actions
// ---------------------------------------------------------------------------

/** Public: shoppers try codes at checkout, so it limits itself per visitor. */
export async function validateCouponAction(code, subtotal, customerEmail, customerPhone) {
  try {
    const requestHeaders = await headers();
    const ip =
      requestHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      requestHeaders.get('x-real-ip') ||
      'anonymous';
    if (!checkRateLimit(`coupon_${ip}`, { limit: 20, windowMs: 60000 }).allowed) {
      return { success: false, error: 'Too many requests. Please slow down and try again shortly.' };
    }

    const safeCode = typeof code === 'string' ? code.trim() : '';
    if (safeCode.length > 50) return { success: false, error: 'Invalid coupon code.' };

    await mongooseConnect();
    const result = await validateCouponLogic(
      safeCode,
      Number(subtotal) || 0,
      normalizeEmail(String(customerEmail || '')),
      String(customerPhone || '').trim()
    );

    if (!result.success) {
      return { success: false, error: result.message };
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
    return { success: false, error: 'Unable to validate coupon right now.' };
  }
}

export async function createCouponAction(data) {
  try {
    const refusal = await refuseCouponChange();
    if (refusal) return refusal;

    const parsed = couponSchema.safeParse(data);
    if (!parsed.success) return { success: false, error: parsed.error.issues[0].message };

    await mongooseConnect();

    // The unique constraint on 'code' will be enforced by Mongoose if the index exists,
    // but doing a quick check ensures a clear error message.
    const existingCoupon = await Coupon.findOne({ code: parsed.data.code });
    if (existingCoupon) {
      return { success: false, error: 'A coupon with this code already exists' };
    }

    const newCoupon = await Coupon.create(parsed.data);
    revalidatePath('/admin/marketing/coupons');

    return { success: true, data: JSON.parse(JSON.stringify(newCoupon)), message: 'Coupon created successfully' };
  } catch (error) {
    // Check for Mongoose validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return { success: false, error: messages.join(', ') };
    }

    // Check for Mongoose duplicate key error (code 11000)
    if (error.code === 11000) {
      return { success: false, error: 'A coupon with this code already exists' };
    }

    return actionFailure(error, 'createCouponAction failed', 'Could not create the coupon. Please try again.');
  }
}

export async function updateCouponAction(couponId, data) {
  try {
    const refusal = await refuseCouponChange();
    if (refusal) return refusal;

    const parsed = couponSchema.safeParse(data);
    if (!parsed.success) return { success: false, error: parsed.error.issues[0].message };

    await mongooseConnect();
    const id = String(couponId);

    const existing = await Coupon.findOne({ code: parsed.data.code, _id: { $ne: id } });
    if (existing) {
      return { success: false, error: 'Coupon code already exists' };
    }

    const updatedCoupon = await Coupon.findByIdAndUpdate(id, parsed.data, { new: true, runValidators: true });

    if (!updatedCoupon) {
      return { success: false, error: 'Coupon not found' };
    }

    revalidatePath('/admin/marketing/coupons');
    return { success: true, coupon: JSON.parse(JSON.stringify(updatedCoupon)) };
  } catch (error) {
    console.error('Error updating coupon:', error);
    if (error.code === 11000) {
      return { success: false, error: 'Coupon code already exists' };
    }
    return { success: false, error: 'Internal server error' };
  }
}

export async function deleteCouponAction(couponId) {
  try {
    const refusal = await refuseCouponChange();
    if (refusal) return refusal;

    await mongooseConnect();
    const deletedCoupon = await Coupon.findByIdAndDelete(String(couponId));
    if (!deletedCoupon) {
      return { success: false, error: 'Coupon not found' };
    }

    revalidatePath('/admin/marketing/coupons');
    return { success: true, message: 'Coupon deleted successfully' };
  } catch (error) {
    console.error('Error deleting coupon:', error);
    return { success: false, error: 'Internal server error' };
  }
}
