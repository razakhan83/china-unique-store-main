import 'server-only';
import { categoryTags } from '@/features/category/category-cache';
import { cacheLife, cacheTag } from 'next/cache';
import Category from '@/models/Category';
import Product from '@/models/Product';
import mongooseConnect from '@/lib/mongooseConnect';
import { optimizeCloudinaryUrl } from '@/lib/cloudinaryImage';
import { normalizeCategoryId } from '@/features/product/product-categories';
import { cleanStoreCopy } from '@/lib/storeCopy';
import { escapeRegex } from '@/lib/escapeRegex';

// Upload details and admin settings. The storefront never reads them.
const ADMIN_ONLY_KEYS = new Set([
  'blurDataURL',
  'secondaryBlurDataURL',
  'tertiaryBlurDataURL',
  'publicId',
  'imagePublicId',
  'secondaryImagePublicId',
  'tertiaryImagePublicId',
  'featuredProductIds',
  'showcaseSelectionMode',
  'storefrontProductLimit',
]);

/** Copies plain data without the admin-only fields, so they are not sent to shoppers. */
export function withoutAdminFields(value) {
  if (Array.isArray(value)) return value.map(withoutAdminFields);
  if (!value || Object.getPrototypeOf(value) !== Object.prototype) return value;

  const copy = {};
  for (const [key, entry] of Object.entries(value)) {
    if (!ADMIN_ONLY_KEYS.has(key)) copy[key] = withoutAdminFields(entry);
  }
  return copy;
}

/** Every category with the fields a product shows. Small and cached, so products never need a second query for it. */
export async function getCategoryIndex() {
  'use cache';
  cacheLife('foreverish');
  cacheTag(categoryTags.all);

  await mongooseConnect();
  const categories = await Category.find({}, 'name slug bgColor').sort({ sortOrder: 1, name: 1 }).lean();
  return categories.map((category) => ({
    _id: category._id.toString(),
    name: category.name,
    slug: category.slug || '',
    bgColor: category.bgColor || '',
  }));
}

/** Finds a category by its id, slug or name. */
export function findCategory(categories, value) {
  const wanted = String(value || '').trim();
  const lower = wanted.toLowerCase();
  return categories.find(
    (category) =>
      category._id === wanted ||
      category.slug === wanted ||
      normalizeCategoryId(category.name) === wanted ||
      category.name.toLowerCase() === lower ||
      cleanStoreCopy(category.name).toLowerCase() === lower,
  );
}

export async function getCategoriesRaw() {
  await mongooseConnect();

  const dbCategories = await Category.find({}).sort({ sortOrder: 1, name: 1 }).lean();
  if (dbCategories.length > 0) {
    return dbCategories.map((category) => ({
      _id: category._id.toString(),
      id: category.slug || normalizeCategoryId(category.name),
      label: cleanStoreCopy(category.name),
      image: optimizeCloudinaryUrl(category.image || ''),
      imagePublicId: category.imagePublicId || '',
      blurDataURL: category.blurDataURL || '',
      secondaryImage: optimizeCloudinaryUrl(category.secondaryImage || ''),
      secondaryImagePublicId: category.secondaryImagePublicId || '',
      secondaryBlurDataURL: category.secondaryBlurDataURL || '',
      tertiaryImage: optimizeCloudinaryUrl(category.tertiaryImage || ''),
      tertiaryImagePublicId: category.tertiaryImagePublicId || '',
      tertiaryBlurDataURL: category.tertiaryBlurDataURL || '',
      bgColor: category.bgColor || '',
      sortOrder: category.sortOrder ?? 0,
      isEnabled: category.isEnabled !== false,
      showOnHome: category.showOnHome !== false,
      storefrontProductLimit: Math.min(24, Math.max(1, Number(category.storefrontProductLimit || 8))),
      featuredProductIds: Array.isArray(category.featuredProductIds)
        ? category.featuredProductIds.map((id) => (id?._id ? id._id.toString() : id.toString())).filter(Boolean)
        : [],
      showcaseSelectionMode: category.showcaseSelectionMode || 'pinned_first',
    }));
  }

  return [];
}

export async function getStoreCategories() {
  'use cache';
  cacheLife('foreverish');
  cacheTag(categoryTags.all);
  const categories = await getCategoriesRaw();
  return withoutAdminFields(
    categories.filter((category) => category.isEnabled !== false && category.id !== 'special-offers'),
  );
}

/** The categories on the public "Shop by Category" page. */
export async function getCategoriesPageItems() {
  try {
    await mongooseConnect();

    const categories = await Category.find({ isEnabled: true, slug: { $ne: 'special-offers' } })
      .sort({ sortOrder: 1, name: 1 })
      .lean();

    return categories.map((cat, idx) => ({
      _id: cat._id.toString(),
      id: cat.slug || cat._id.toString(),
      name: cat.name,
      slug: cat.slug,
      image: cat.image || '',
      secondaryImage: cat.secondaryImage || '',
      tertiaryImage: cat.tertiaryImage || '',
      index: idx,
    }));
  } catch (error) {
    console.error('Failed to load categories page data:', error);
    return [];
  }
}

/** Number of products per category id. */
export async function getCategoryProductCountMap() {
  const counts = await Product.aggregate([
    { $unwind: "$Category" },
    {
      $group: {
        _id: "$Category",
        productCount: { $sum: 1 },
      },
    },
  ]);

  return new Map(counts.map((entry) => [String(entry._id), Number(entry.productCount || 0)]));
}

/** Every category with all stored fields and its product count, for GET /api/categories. */
export async function getCategoryList() {
  await mongooseConnect();

  const [categories, productCountMap] = await Promise.all([
    Category.find({
      slug: { $nin: ['special-offers', 'new-arrivals', 'featured', 'best-sellers'] },
    }).sort({ sortOrder: 1, name: 1 }).lean(),
    getCategoryProductCountMap(),
  ]);

  return categories.map((category) => ({
    ...category,
    _id: category._id.toString(),
    image: optimizeCloudinaryUrl(category.image || ''),
    bgColor: category.bgColor || '',
    secondaryImage: optimizeCloudinaryUrl(category.secondaryImage || ''),
    tertiaryImage: optimizeCloudinaryUrl(category.tertiaryImage || ''),
    productCount: productCountMap.get(String(category._id)) || 0,
    showOnHome: category.showOnHome !== false,
    storefrontProductLimit: Math.min(24, Math.max(1, Number(category.storefrontProductLimit || 8))),
    featuredProductIds: Array.isArray(category.featuredProductIds)
      ? category.featuredProductIds.map((id) => (id?._id ? id._id.toString() : id.toString())).filter(Boolean)
      : [],
    showcaseSelectionMode: category.showcaseSelectionMode || 'pinned_first',
  }));
}

/** The products an admin can pin in a category's showcase. Null when the category does not exist. */
export async function getCategoryShowcaseProducts(id, search = '') {
  await mongooseConnect();

  const category = await Category.findById(id).lean();
  if (!category) return null;

  const filter = {
    Category: category._id,
  };

  if (search) {
    filter.Name = { $regex: escapeRegex(search), $options: 'i' };
  }

  const products = await Product.find(filter)
    .select('Name Price discountedPrice isDiscounted Images StockStatus stockQuantity showOnStore isFeatured createdAt')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return {
    products: products.map((p) => {
      const firstImage = Array.isArray(p.Images) && p.Images.length > 0 ? p.Images[0] : null;
      const imageUrl = firstImage?.url || firstImage?.secure_url || (typeof firstImage === 'string' ? firstImage : '');

      return {
        _id: p._id.toString(),
        name: p.Name || 'Untitled Product',
        price: p.Price || 0,
        discountedPrice: p.discountedPrice || null,
        isDiscounted: Boolean(p.isDiscounted),
        image: optimizeCloudinaryUrl(imageUrl),
        stockStatus: p.StockStatus || (p.stockQuantity > 0 ? 'In Stock' : 'Out of Stock'),
        stockQuantity: p.stockQuantity ?? 0,
        showOnStore: p.showOnStore !== false,
        isFeatured: Boolean(p.isFeatured),
        createdAt: p.createdAt,
      };
    }),
    category: {
      _id: category._id.toString(),
      name: category.name,
      storefrontProductLimit: category.storefrontProductLimit ?? 8,
      featuredProductIds: Array.isArray(category.featuredProductIds)
        ? category.featuredProductIds.map((pid) => (pid?._id ? pid._id.toString() : pid.toString())).filter(Boolean)
        : [],
      showcaseSelectionMode: category.showcaseSelectionMode || 'pinned_first',
    },
  };
}

export async function getAdminCategories() {
  await mongooseConnect();

  const [categories, productCountMap] = await Promise.all([
    Category.find({
      slug: { $nin: ['special-offers', 'new-arrivals', 'featured', 'best-sellers'] },
    }).sort({ sortOrder: 1, name: 1 }).lean(),
    getCategoryProductCountMap(),
  ]);

  return categories.map((category, index) => ({
    _id: category._id.toString(),
    name: category.name,
    slug: category.slug,
    bgColor: category.bgColor || '',
    image: optimizeCloudinaryUrl(category.image || ''),
    imagePublicId: category.imagePublicId || '',
    blurDataURL: category.blurDataURL || '',
    secondaryImage: optimizeCloudinaryUrl(category.secondaryImage || ''),
    secondaryImagePublicId: category.secondaryImagePublicId || '',
    secondaryBlurDataURL: category.secondaryBlurDataURL || '',
    tertiaryImage: optimizeCloudinaryUrl(category.tertiaryImage || ''),
    tertiaryImagePublicId: category.tertiaryImagePublicId || '',
    tertiaryBlurDataURL: category.tertiaryBlurDataURL || '',
    sortOrder: Number(category.sortOrder ?? index) || 0,
    isEnabled: category.isEnabled !== false,
    showOnHome: category.showOnHome !== false,
    productCount: productCountMap.get(String(category._id)) || 0,
    storefrontProductLimit: Math.min(24, Math.max(1, Number(category.storefrontProductLimit || 8))),
    featuredProductIds: Array.isArray(category.featuredProductIds)
      ? category.featuredProductIds.map((id) => (id?._id ? id._id.toString() : id.toString())).filter(Boolean)
      : [],
    showcaseSelectionMode: category.showcaseSelectionMode || 'pinned_first',
  }));
}

/** Every category, for the sitemap, which caches the result. */
export async function getSitemapCategories() {
  await mongooseConnect();
  return Category.find({}).select('slug name updatedAt').lean();
}
