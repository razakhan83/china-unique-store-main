import 'server-only';
import { approvedReviewFilter } from '@/features/review/review-status';
import { reviewTags } from '@/features/review/review-cache';
import { productTags } from '@/features/product/product-cache';
import { escapeRegex } from '@/lib/escapeRegex';
import mongoose from 'mongoose';
import { cacheLife, cacheTag } from 'next/cache';
import Product from '@/models/Product';
import Review from '@/models/Review';
import mongooseConnect from '@/lib/mongooseConnect';
import { measureDataAccess } from '@/lib/measureDataAccess';

export async function getStorefrontTestimonials(limit = 10) {
  'use cache';
  cacheLife('foreverish');
  // Shows the name and photo of each product, so product edits refresh it too.
  cacheTag(reviewTags.all, reviewTags.testimonials, productTags.all, productTags.lists);

  await mongooseConnect();
  const Review = (await import('@/models/Review')).default;
  const safeLimit = Math.min(10, Math.max(1, Number(limit) || 10));

  const reviews = await Review.find({
    showOnHome: true,
    ...approvedReviewFilter,
    comment: { $exists: true, $nin: [null, ''] },
  })
    .sort({ updatedAt: -1, createdAt: -1 })
    .limit(safeLimit)
    .populate({ path: 'productId', select: 'Name slug Images' })
    .lean();

  return reviews
    .map((review) => ({
      _id: review._id.toString(),
      userName: review.userName || 'Customer',
      rating: Number(review.rating || 5),
      comment: String(review.comment || '').trim(),
      productName: review.productId?.Name || '',
      productSlug: review.productId?.slug || review.productId?._id?.toString?.() || '',
      productImage: review.productId?.Images?.[0]?.url || '',
      createdAt: review.createdAt ? new Date(review.createdAt).toISOString() : null,
    }))
    .filter((review) => review.comment.length > 0);
}

export async function getApprovedReviews(productId) {
  'use cache';
  cacheLife('foreverish');
  cacheTag(reviewTags.product(productId), reviewTags.all);

  const safeProductId = String(productId || '').trim();
  if (!safeProductId) return [];

  await mongooseConnect();
  const Review = (await import('@/models/Review')).default;

  // Cast to ObjectId when valid so Mongoose can use the indexed ObjectId field correctly
  const queryId = mongoose.Types.ObjectId.isValid(safeProductId)
    ? new mongoose.Types.ObjectId(safeProductId)
    : safeProductId;

  const reviews = await Review.find({ productId: queryId, ...approvedReviewFilter })
    .sort({ createdAt: -1 })
    .lean();

  return reviews.map((review) => ({
    ...review,
    _id: review._id.toString(),
    productId: review.productId?.toString?.() || safeProductId,
    userId: review.userId?.toString?.() || null,
    createdAt: review.createdAt ? new Date(review.createdAt).toISOString() : null,
    updatedAt: review.updatedAt ? new Date(review.updatedAt).toISOString() : null,
  }));
}

/** Approved reviews with all stored fields, straight from the database, for GET /api/reviews. */
export async function getLiveApprovedReviews(productId) {
  await mongooseConnect();
  const resolvedProductId = mongoose.Types.ObjectId.isValid(productId)
    ? new mongoose.Types.ObjectId(productId)
    : productId;

  return Review.find({ productId: resolvedProductId, ...approvedReviewFilter })
    .sort({ createdAt: -1 })
    .lean();
}

/** The 100 newest reviews of any status, for GET /api/admin/reviews. */
export async function getLatestAdminReviews() {
  await mongooseConnect();

  const reviews = await Review.find({})
    .populate('productId', 'Name slug')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return reviews.map((review) => ({
    ...review,
    _id: review._id.toString(),
    productId: review.productId
      ? {
          ...review.productId,
          _id: review.productId._id.toString(),
        }
      : null,
    userId: review.userId ? review.userId.toString() : null,
    createdAt: review.createdAt?.toISOString(),
    updatedAt: review.updatedAt?.toISOString(),
  }));
}

export async function getProductReviewSummary(productId) {
  'use cache';
  cacheLife('foreverish');
  cacheTag(reviewTags.product(productId));

  const safeProductId = String(productId || '').trim();
  if (!safeProductId) {
    return {
      averageRating: 0,
      reviewCount: 0,
    };
  }

  return measureDataAccess(`getProductReviewSummary(${safeProductId})`, async () => {
    await mongooseConnect();
    const Review = (await import('@/models/Review')).default;

    const queryId = mongoose.Types.ObjectId.isValid(safeProductId)
      ? new mongoose.Types.ObjectId(safeProductId)
      : safeProductId;

    const [summary] = await Review.aggregate([
      { $match: { productId: queryId, ...approvedReviewFilter } },
      {
        $group: {
          _id: null,
          averageRating: { $avg: '$rating' },
          reviewCount: { $sum: 1 },
        },
      },
    ]);

    return {
      averageRating: Number(summary?.averageRating || 0),
      reviewCount: Number(summary?.reviewCount || 0),
    };
  });
}

export async function getAdminReviewsPage({
  search = '',
  page = 1,
  limit = 12,
} = {}) {
  await mongooseConnect();
  const Review = (await import('@/models/Review')).default;

  const safeSearch = String(search || '').trim();
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.max(1, Number(limit) || 12);

  const query = {};

  if (safeSearch) {
    const searchRegex = new RegExp(escapeRegex(safeSearch), 'i');
    const matchedProducts = await Product.find(
      {
        $or: [{ Name: searchRegex }, { slug: searchRegex }],
      },
      '_id',
    ).lean();

    query.$or = [{ userName: searchRegex }, { comment: searchRegex }];

    if (matchedProducts.length > 0) {
      query.$or.push({ productId: { $in: matchedProducts.map((product) => product._id) } });
    }
  }

  const skip = (safePage - 1) * safeLimit;

  const [items, total, totalReviews, recentReviews, featuredReviews, ratings] = await Promise.all([
    Review.find(query)
      .populate('productId', 'Name slug Images')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .lean(),
    Review.countDocuments(query),
    Review.countDocuments(),
    Review.countDocuments({ createdAt: { $gt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } }),
    Review.countDocuments({ showOnHome: true }),
    Review.aggregate([{ $group: { _id: null, average: { $avg: '$rating' } } }]),
  ]);

  return {
    items: items.map((review) => ({
      ...review,
      _id: review._id.toString(),
      showOnHome: Boolean(review.showOnHome),
      productId: review.productId
        ? {
            ...review.productId,
            _id: review.productId._id.toString(),
          }
        : null,
      userId: review.userId ? review.userId.toString() : null,
      createdAt: review.createdAt?.toISOString(),
      updatedAt: review.updatedAt?.toISOString(),
    })),
    total,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.ceil(total / safeLimit),
    hasMore: skip + safeLimit < total,
    searchTerm: safeSearch,
    summary: {
      totalReviews,
      recentReviews,
      featuredReviews,
      averageRating: Number(ratings[0]?.average || 0),
    },
  };
}
