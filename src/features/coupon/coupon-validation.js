import 'server-only';

import { z } from 'zod';

const couponDate = (message) =>
  z.union([z.string().min(1, message), z.date()], { error: message }).pipe(z.coerce.date({ error: message }));

/** What an admin may save, for both a new and an edited coupon. Anything else that is sent is dropped. */
export const couponSchema = z
  .object({
    code: z
      .string('Coupon code is required')
      .trim()
      .min(1, 'Coupon code is required')
      .max(50, 'Coupon code is too long')
      .toUpperCase(),
    description: z.string().trim().max(1000, 'Description is too long').default(''),
    discountType: z.enum(['percentage', 'fixed_amount', 'free_shipping'], { error: 'Choose a valid discount type' }),
    discountValue: z.number('Discount value must be a number').min(0, 'Discount value cannot be negative').default(0),
    minOrderAmount: z
      .number('Minimum order amount must be a number')
      .min(0, 'Minimum order amount cannot be negative')
      .default(0),
    // Empty or 0 means unlimited.
    usageLimitPerCoupon: z
      .number('Usage limit must be a number')
      .min(0, 'Usage limit cannot be negative')
      .nullish()
      .transform((value) => value || null),
    usageLimitPerUser: z
      .number('Usage limit per customer must be a number')
      .min(0, 'Usage limit per customer cannot be negative')
      .nullable()
      .default(1),
    startDate: couponDate('Start date is required'),
    endDate: couponDate('End date is required'),
    isActive: z.boolean().default(true),
  })
  .refine((coupon) => coupon.endDate >= coupon.startDate, {
    error: 'End date must be after start date',
    path: ['endDate'],
  })
  .refine((coupon) => coupon.discountType !== 'percentage' || coupon.discountValue <= 100, {
    error: 'A percentage discount cannot be more than 100',
    path: ['discountValue'],
  })
  .transform((coupon) => (coupon.discountType === 'free_shipping' ? { ...coupon, discountValue: 0 } : coupon));

/**
 * Coupon rules shared by checkout (submitOrderAction) and the "Apply" button
 * (validateCouponAction). Callers must connect to MongoDB first.
 * Returns the coupon as a plain object (query uses .lean()).
 */
export async function validateCouponLogic(code, subtotal, email, phone) {
  if (!code) return { success: false, message: 'Coupon code is required.' };
  const Coupon = (await import('@/models/Coupon')).default;

  const coupon = await Coupon.findOne({ code: code.toUpperCase() }).lean();
  if (!coupon) return { success: false, message: 'Invalid coupon code.' };
  if (!coupon.isActive) return { success: false, message: 'This coupon is no longer active.' };

  const now = new Date();
  if (coupon.startDate && now < coupon.startDate) return { success: false, message: 'This coupon is not valid yet.' };
  if (coupon.endDate && now > coupon.endDate) return { success: false, message: 'This coupon has expired.' };
  if (coupon.minOrderAmount > 0 && subtotal < coupon.minOrderAmount) return { success: false, message: `Minimum order amount of Rs. ${coupon.minOrderAmount} required.` };
  if (coupon.usageLimitPerCoupon && coupon.usedCount >= coupon.usageLimitPerCoupon) return { success: false, message: 'This coupon has reached its usage limit.' };

  // Check per-user limit
  if (coupon.usageLimitPerUser) {
    if (!email && !phone) {
      return { success: false, message: 'Please enter your email or phone number in the checkout form to use this coupon.' };
    }

    const Order = (await import('@/models/Order')).default;
    const query = { couponCode: coupon.code, status: { $ne: 'Cancelled' }, isDraft: { $ne: true } };
    if (email && phone) {
      query.$or = [{ customerEmail: email }, { customerPhone: phone }];
    } else if (email) {
      query.customerEmail = email;
    } else {
      query.customerPhone = phone;
    }

    const pastUses = await Order.countDocuments(query);
    if (pastUses >= coupon.usageLimitPerUser) {
      return { success: false, message: `You have already used this coupon the maximum number of times (${coupon.usageLimitPerUser}).` };
    }
  }

  return { success: true, coupon };
}
