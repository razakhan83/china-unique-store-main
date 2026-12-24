'use server';

import { headers } from 'next/headers';
import { updateTag } from 'next/cache';
import { getServerSession } from 'next-auth';
import mongoose from 'mongoose';
import { z } from 'zod';
import { dashboardTags } from '@/features/dashboard/dashboard-cache';
import { homeTags } from '@/features/home/home-cache';
import { getAccountOrderFilter, isOrderOwnedByAccount } from '@/features/order/order-ownership';
import { reviewTags } from '@/features/review/review-cache';
import { normalizeEmail } from '@/features/user/user-admin-emails';
import { authOptions } from '@/features/user/user-auth';
import { requireApiAdmin } from '@/features/user/user-guards';
import { actionFailure } from '@/lib/actionFailure';
import mongooseConnect from '@/lib/mongooseConnect';
import { checkRateLimit } from '@/lib/rateLimit';
import { reviewSchema } from '@/lib/validation';
import Notification from '@/models/Notification';
import Order from '@/models/Order';
import Product from '@/models/Product';
import Review from '@/models/Review';
import User from '@/models/User';

// The rating is checked per product below, so one bad line does not refuse the others.
const orderReviewsSchema = z.object({
  orderId: z.string().trim().min(1).max(100),
  secureToken: z.string().max(500).nullish(),
  reviews: z
    .array(
      z.object({
        productId: z.string().min(1).max(500),
        rating: z.unknown().optional(),
        comment: z.string().trim().max(2000, 'Comment is too long').nullish(),
      }),
    )
    .max(200),
});

const reviewChangeSchema = z.object({
  id: z.string('Review ID is required').min(1, 'Review ID is required'),
  status: z.enum(['Approved', 'Rejected'], 'Invalid status').optional(),
  showOnHome: z.boolean().optional(),
});

/** Same limit the proxy puts on /api/reviews. Returns the error to send back, or null. */
async function getRateLimitError() {
  const requestHeaders = await headers();
  const ip =
    requestHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    requestHeaders.get('x-real-ip') ||
    'anonymous';
  const { allowed } = checkRateLimit(`reviews_${ip}`, { limit: 20, windowMs: 60000 });
  return allowed
    ? null
    : { success: false, error: 'Too many requests. Please slow down and try again shortly.' };
}

/** The productId of an order item may be a real ObjectId string or a slug. */
async function findReviewedProduct(productId) {
  let product = null;
  if (mongoose.Types.ObjectId.isValid(productId)) {
    product = await Product.findById(productId).select('_id slug Name').lean();
  }
  if (!product) {
    product = await Product.findOne({ slug: productId }).select('_id slug Name').lean();
  }
  return product;
}

async function findOrCreateReviewer(email, sessionName) {
  const user = await User.findOne({ email }).select('_id name').lean();
  if (user) return user;
  return User.findOneAndUpdate(
    { email },
    { name: sessionName || 'Customer', email },
    { upsert: true, new: true }
  ).select('_id name').lean();
}

function refreshReviews(...productIds) {
  productIds.forEach((productId) => updateTag(reviewTags.product(productId)));
  updateTag(reviewTags.all);
  updateTag(reviewTags.testimonials);
  updateTag(dashboardTags.all); // the dashboard lists the newest reviews
}

/** Submits one review, for a signed-in customer or a guest with a private order link. */
export async function submitReviewAction(payload) {
  try {
    const rateLimitError = await getRateLimitError();
    if (rateLimitError) return rateLimitError;

    const session = await getServerSession(authOptions);
    const validation = reviewSchema.safeParse(payload);
    if (!validation.success) {
      return { success: false, error: validation.error.issues?.[0]?.message || 'Validation failed' };
    }
    const { productId, rating, comment, images } = validation.data;
    // Always text: an object here would act as a query operator and match any order.
    const orderId = String(payload.orderId || '');
    const secureToken = String(payload.secureToken || '');

    // Must be either authenticated or provide valid guest order verification
    if ((!session || !session.user) && (!orderId || !secureToken)) {
      return { success: false, error: 'Unauthorized. Please sign in or provide a valid delivered order.' };
    }

    await mongooseConnect();

    const product = await findReviewedProduct(productId);
    if (!product) {
      return { success: false, error: 'Product not found' };
    }

    const resolvedProductId = product._id;
    const productIdentifiers = Array.from(
      new Set([resolvedProductId.toString(), product.slug, productId].filter(Boolean))
    );

    let reviewerName = 'Verified Customer';
    let reviewerUserId = null;
    let verifiedOrderId = null;

    // Case 1: Authenticated User
    if (session?.user?.email) {
      const email = normalizeEmail(session.user.email);
      const user = await findOrCreateReviewer(email, session.user.name);

      reviewerName = user.name || session.user.name || 'Customer';
      reviewerUserId = user._id;

      const eligibleOrder = await Order.findOne({
        status: { $in: ['Delivered', 'delivered'] },
        items: {
          $elemMatch: {
            productId: { $in: productIdentifiers },
            isReviewed: { $ne: true },
          },
        },
        ...getAccountOrderFilter(email),
      }).select('_id orderId').lean();

      if (!eligibleOrder) {
        return { success: false, error: 'Only delivered customers can review this product' };
      }

      verifiedOrderId = eligibleOrder._id;
    }
    // Case 2: Guest User with orderId + secureToken
    else if (orderId && secureToken) {
      const guestOrder = await Order.findOne({
        orderId,
        secureToken,
        status: { $in: ['Delivered', 'delivered'] },
        items: {
          $elemMatch: {
            productId: { $in: productIdentifiers },
            isReviewed: { $ne: true }
          }
        }
      }).select('_id orderId customerName').lean();

      if (!guestOrder) {
        return { success: false, error: 'Valid delivered order is required to submit a review' };
      }

      reviewerName = guestOrder.customerName || 'Verified Customer';
      verifiedOrderId = guestOrder._id;
    }

    const review = await Review.create({
      productId: resolvedProductId,
      userId: reviewerUserId,
      userName: reviewerName,
      rating: Number(rating),
      comment: comment || '',
      images: images || [],
    });

    // Mark item as reviewed in order
    if (verifiedOrderId) {
      await Order.updateOne(
        { _id: verifiedOrderId, 'items.productId': { $in: productIdentifiers } },
        { $set: { 'items.$.isReviewed': true } }
      );
    }

    // Create Admin Notification
    await Notification.create({
      type: 'review',
      message: `${reviewerName} left a ${rating}-star rating on ${product.Name}`,
      link: `/admin/reviews?id=${review._id}`,
      metadata: {
        id: resolvedProductId.toString(),
        userName: reviewerName,
        rating: Number(rating),
      }
    });

    refreshReviews(resolvedProductId.toString(), productId);

    return { success: true, data: JSON.parse(JSON.stringify(review)) };
  } catch (error) {
    return actionFailure(error, 'submitReviewAction failed', 'Could not save your review. Please try again.');
  }
}

/** Submits reviews for several products of one delivered order. `errors` lists the products that were refused. */
export async function submitOrderReviewsAction(payload) {
  try {
    const rateLimitError = await getRateLimitError();
    if (rateLimitError) return rateLimitError;

    const session = await getServerSession(authOptions);
    if (!session) {
      return { success: false, error: 'Unauthorized' };
    }

    const parsed = orderReviewsSchema.safeParse(payload);
    if (!parsed.success) {
      const isTooLong = parsed.error.issues[0].path.at(-1) === 'comment';
      return { success: false, error: isTooLong ? parsed.error.issues[0].message : 'Invalid request data' };
    }
    const { orderId, secureToken, reviews } = parsed.data;

    await mongooseConnect();

    // Look up the DB user so we have a real ObjectId for userId
    const email = normalizeEmail(session.user.email);
    const dbUser = await findOrCreateReviewer(email, session.user.name);

    // Check if order exists and belongs to user
    const order = await Order.findById(orderId).select('_id customerEmail isGuestOrder secureToken status items').lean();
    if (!order) {
      return { success: false, error: 'Order not found' };
    }

    // Same access rule as the order page: the account owns it, or the private order link was used
    const hasOrderToken = Boolean(order.secureToken) && order.secureToken === secureToken;
    if (!isOrderOwnedByAccount(order, email) && !hasOrderToken) {
      return { success: false, error: 'Unauthorized' };
    }

    if (order.status !== 'Delivered') {
      return { success: false, error: 'Only delivered orders can be reviewed' };
    }

    const results = [];
    const errors = [];
    // Only products that are in this order and not yet reviewed, once each.
    const reviewable = new Set(
      (order.items || []).filter((item) => !item.isReviewed).map((item) => String(item.productId)),
    );

    for (const reviewData of reviews) {
      const { productId, comment } = reviewData;
      const rating = Number(reviewData.rating);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        errors.push({ productId, error: 'Please choose a rating from 1 to 5' });
        continue;
      }
      if (!reviewable.delete(String(productId))) {
        errors.push({ productId, error: 'This product is not waiting for a review on this order' });
        continue;
      }

      const product = await findReviewedProduct(productId);
      if (!product) {
        errors.push({ productId, error: 'This product could not be found' });
        continue;
      }

      // Always use the real Mongo _id for the Review reference
      const resolvedProductId = product._id;

      const newReview = await Review.create({
        productId: resolvedProductId,
        userId: dbUser._id,
        userName: dbUser.name || session.user.name,
        rating,
        comment: comment || '',
      });

      // Order.items.productId is a String, so match by its original value
      await Order.updateOne(
        { _id: orderId, 'items.productId': productId },
        { $set: { 'items.$.isReviewed': true } },
      );

      await Notification.create({
        type: 'review',
        message: `${dbUser.name} left a ${rating}-star rating on ${product.Name}`,
        link: `/admin/reviews?id=${newReview._id}`,
        metadata: {
          id: resolvedProductId.toString(),
          userName: dbUser.name,
          rating,
        },
      });

      refreshReviews(resolvedProductId.toString(), productId);

      results.push(newReview);
    }

    if (errors.length > 0 && results.length === 0) {
      return { success: false, error: 'Some products could not be reviewed.', errors };
    }

    return {
      success: true,
      message: 'Reviews submitted successfully',
      results: JSON.parse(JSON.stringify(results)),
      ...(errors.length > 0 ? { errors } : {}),
    };
  } catch (error) {
    return actionFailure(error, 'submitOrderReviewsAction failed', 'Could not save your reviews. Please try again.');
  }
}

/** Moderates a review: `{ id, status }` approves or rejects it, `{ id, showOnHome }` features it on Home. */
export async function updateReviewAction(payload) {
  try {
    const auth = await requireApiAdmin({ permission: 'editProducts' });
    if (auth.error) return await auth.error.json();
    const parsed = reviewChangeSchema.safeParse(payload);
    if (!parsed.success) return { success: false, error: parsed.error.issues[0].message };
    const { id, status, showOnHome } = parsed.data;

    await mongooseConnect();

    // Handle showOnHome toggle
    if (typeof showOnHome === 'boolean') {
      if (showOnHome) {
        const featuredCount = await Review.countDocuments({ showOnHome: true, _id: { $ne: id } });
        if (featuredCount >= 10) {
          return {
            success: false,
            error: 'Maximum 10 reviews can be featured on Home. Please remove another review first.',
          };
        }
      }

      const updateData = { showOnHome };
      // If featuring on home, automatically ensure review is approved
      if (showOnHome) {
        updateData.status = 'Approved';
        updateData.isApproved = true;
      }

      const result = await Review.findByIdAndUpdate(id, updateData, { new: true });
      if (!result) {
        return { success: false, error: 'Review not found' };
      }

      refreshReviews(result.productId?.toString?.() || result.productId);
      updateTag(homeTags.storefront);

      return {
        success: true,
        message: showOnHome ? 'Review featured on Home page' : 'Review removed from Home page',
        data: { _id: result._id.toString(), showOnHome: result.showOnHome, status: result.status },
      };
    }

    // Handle status change
    if (status) {
      const updatePayload = {
        status,
        isApproved: status === 'Approved',
      };
      if (status === 'Rejected') {
        updatePayload.showOnHome = false;
      }

      const result = await Review.findByIdAndUpdate(id, updatePayload, { new: true });

      if (!result) {
        return { success: false, error: 'Review not found' };
      }

      refreshReviews(result.productId?.toString?.() || result.productId);

      return { success: true, message: `Review ${status.toLowerCase()} successfully` };
    }

    return { success: false, error: 'No valid action provided' };
  } catch (error) {
    console.error('Admin reviews PATCH error:', error);
    return { success: false, error: 'Failed to update review' };
  }
}

