import { productTags } from '@/features/product/product-cache';
import 'server-only';
import { revalidateTag } from 'next/cache';

/**
 * Call after one product changes. Its own page and every product list show the change at once.
 * Other product pages only mention it under "related", so they stay instant and refresh in the
 * background. Pass everyPage when the product must disappear everywhere right away.
 */
export function refreshProduct(product, { previousSlug = '', everyPage = false } = {}) {
  for (const key of new Set([product?.slug, product?._id?.toString(), previousSlug])) {
    if (key) revalidateTag(productTags.detail(key), { expire: 0 });
  }
  revalidateTag(productTags.lists, everyPage ? { expire: 0 } : 'max');
  revalidateTag(productTags.all, everyPage ? { expire: 0 } : 'max');
}
