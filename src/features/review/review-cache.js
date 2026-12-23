/** Cache tags for this feature. Queries and the writes that refresh them both read these. */
export const reviewTags = {
  all: 'all-reviews',
  testimonials: 'storefront-testimonials',
  product: (productId) => `reviews-${productId}`,
};
