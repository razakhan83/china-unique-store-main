/** Cache tags for this feature. Queries and the writes that refresh them both read these. */
export const productTags = {
  all: 'products',
  lists: 'product-lists',
  feeds: 'feeds',
  /** @param {string} key a product id or slug */
  detail: (key) => `product-${key}`,
};
