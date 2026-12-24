/** Cache tags for this feature. Queries and the writes that refresh them both read these. */
export const productTags = {
  all: 'products',
  lists: 'product-lists',
  /** @param {string} key a product id or slug */
  detail: (key) => `product-${key}`,
};

/** URLs that double as browser cache keys. */
export const productKeys = {
  /** Product search in the admin pickers. */
  catalog: (query = '', limit = 40) =>
    query
      ? `/api/admin/products/catalog?q=${encodeURIComponent(query)}&limit=${limit}`
      : `/api/admin/products/catalog?limit=${limit}`,
};
