import 'server-only';
import { getProductReviewSummary } from '@/features/review/review-queries';

const EMPTY_REVIEW_SUMMARY = {
  averageRating: 0,
  reviewCount: 0,
};

/** The product page also works without its rating, so a failed lookup counts as "no reviews". */
export async function getProductReviewSummaryOrEmpty(productId) {
  try {
    return await getProductReviewSummary(productId);
  } catch (error) {
    console.error(`[storefront/product] review summary fallback for ${productId}:`, error.message);
    return EMPTY_REVIEW_SUMMARY;
  }
}
