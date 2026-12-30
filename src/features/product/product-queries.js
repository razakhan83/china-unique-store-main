import 'server-only';
import { notFound } from 'next/navigation';
import { productTags } from '@/features/product/product-cache';
import { categoryTags } from '@/features/category/category-cache';
import { settingsTags } from '@/features/settings/settings-cache';
import { escapeRegex } from '@/lib/escapeRegex';
import mongoose from 'mongoose';
import { cacheLife, cacheTag } from 'next/cache';
import { cache } from 'react';
import Category from '@/models/Category';
import Order from '@/models/Order';
import Product from '@/models/Product';
import Settings from '@/models/Settings';
import StockRequest from '@/models/StockRequest';
import User from '@/models/User';
import { activeDiscountMongoFilter, isDiscountActive, isStorefrontDiscountVisible, limitedTimeOfferMongoFilter, resolveDiscountType } from '@/features/product/product-discount';
import mongooseConnect from '@/lib/mongooseConnect';
import { getVendors, normalizeVendorSnapshot } from '@/features/vendor/vendor-queries';
import { getSiteUrl } from '@/lib/siteUrl';
import { getProductCategories, getProductCategoryNames, normalizeCategoryId } from '@/features/product/product-categories';
import { getPrimaryProductImage, normalizeProductImages } from '@/features/product/product-images';
import { measureDataAccess } from '@/lib/measureDataAccess';
import { cleanStoreCopy } from '@/lib/storeCopy';
import { getCategoryIndex, findCategory } from '@/features/category/category-queries';
import { getSettingsRaw } from '@/features/settings/settings-queries';
import { normalizeEmail } from '@/features/user/user-admin-emails';

const PRODUCT_CARD_PROJECTION = [
  'Name',
  'shortDescription',
  'Price',
  'compareAtPrice',
  'Images',
  'Category',
  'StockStatus',
  'slug',
  'showOnStore',
  'createdAt',
  'updatedAt',
  'discountPercentage',
  'isDiscounted',
  'discountedPrice',
  'discountType',
  'discountEndsAt',
  'isNewArrival',
  'isBestSelling',
  'isFeatured',
  'featuredPriority',
  'tags',
  'primaryTag',
].join(' ');

const PRODUCT_DETAIL_PROJECTION = [
  PRODUCT_CARD_PROJECTION,
  'Description',
  'stockQuantity',
  'seoTitle',
  'seoDescription',
  'seoKeywords',
  'seoCanonicalUrl',
  'seoOgTitle',
  'seoOgDescription',
  'seoOgImage',
  'seoOgImageRatio',
  'seoOgImageFit',
  'vendors',
  'packOptions',
  'bulletPoints',
  'specifications',
].join(' ');

const PRODUCT_ADMIN_PROJECTION = [
  PRODUCT_CARD_PROJECTION,
  'Description',
  'stockQuantity',
  'vendors',
  'packOptions',
  'bulletPoints',
  'specifications',
].join(' ');

function serializeProduct(product) {
  const { Image, ImageURL, vendors, ...safeProduct } = product;

  return {
    ...safeProduct,
    _id: safeProduct._id.toString(),
    id: safeProduct.slug || safeProduct._id.toString(),
    slug: safeProduct.slug || safeProduct._id.toString(),
    Name: cleanStoreCopy(safeProduct.Name),
    shortDescription: cleanStoreCopy(safeProduct.shortDescription),
    Description: cleanStoreCopy(safeProduct.Description),
    Category: getProductCategories(safeProduct),
    Images: normalizeProductImages(safeProduct.Images),
    createdAt: safeProduct.createdAt ? new Date(safeProduct.createdAt).toISOString() : null,
    updatedAt: safeProduct.updatedAt ? new Date(safeProduct.updatedAt).toISOString() : null,
    isNewArrival: safeProduct.isNewArrival === true,
    isBestSelling: safeProduct.isBestSelling === true,
    isFeatured: safeProduct.isFeatured === true,
    isFreeDelivery: safeProduct.isFreeDelivery === true,
    featuredPriority: Number(safeProduct.featuredPriority || 0),
    tags: Array.isArray(safeProduct.tags) ? safeProduct.tags.map(cleanStoreCopy) : [],
    primaryTag: cleanStoreCopy(safeProduct.primaryTag || ''),
  };
}

function toImageUrls(images, limit = Infinity) {
  return Array.isArray(images) ? images.slice(0, limit).map((image) => ({ url: image.url })) : [];
}

/** What a product card shows and what the cart needs from it. Keep it small: lists send dozens. */
export function toProductCardItem(product) {
  return {
    id: product.id,
    _id: product._id,
    slug: product.slug,
    Name: cleanStoreCopy(product.Name),
    Price: Number(product.Price || 0),
    compareAtPrice: product.compareAtPrice != null ? Number(product.compareAtPrice) : null,
    Category: product.Category,
    Images: toImageUrls(product.Images, 2),
    StockStatus: product.StockStatus || 'Out of Stock',
    showOnStore: product.showOnStore !== false,
    isBestSelling: product.isBestSelling === true,
    isFreeDelivery: product.isFreeDelivery === true,
    averageRating: Number(product.averageRating || 0),
    reviewCount: Number(product.reviewCount || 0),
    discountPercentage: isStorefrontDiscountVisible(product) ? Number(product.discountPercentage || 0) : 0,
    isDiscounted: isStorefrontDiscountVisible(product),
    discountedPrice: isStorefrontDiscountVisible(product) && product.discountedPrice != null ? Number(product.discountedPrice) : null,
    discountType: resolveDiscountType(product),
    discountEndsAt: product.discountEndsAt ? new Date(product.discountEndsAt).toISOString() : null,
    primaryTag: cleanStoreCopy(product.primaryTag || ''),
  };
}

function toProductDetailView(product) {
  return {
    id: product.id,
    _id: product._id,
    slug: product.slug,
    Name: cleanStoreCopy(product.Name),
    Description: cleanStoreCopy(product.Description || ''),
    shortDescription: cleanStoreCopy(product.shortDescription || ''),
    bulletPoints: Array.isArray(product.bulletPoints) 
      ? product.bulletPoints.map(bp => cleanStoreCopy(String(bp || '')))
      : [],
    specifications: Array.isArray(product.specifications) 
      ? product.specifications.map(s => ({
          name: cleanStoreCopy(String(s?.name || '')),
          value: cleanStoreCopy(String(s?.value || ''))
        }))
      : [],
    Price: Number(product.Price || 0),
    compareAtPrice: product.compareAtPrice != null ? Number(product.compareAtPrice) : null,
    Category: product.Category,
    Images: toImageUrls(product.Images),
    StockStatus: product.StockStatus || 'Out of Stock',
    showOnStore: product.showOnStore !== false,
    stockQuantity: Number(product.stockQuantity || 0),
    createdAt: product.createdAt,
    discountPercentage: Number(product.discountPercentage || 0),
    isDiscounted: isStorefrontDiscountVisible(product),
    discountedPrice: product.discountedPrice != null ? Number(product.discountedPrice) : null,
    discountType: resolveDiscountType(product),
    discountEndsAt: product.discountEndsAt ? new Date(product.discountEndsAt).toISOString() : null,
    packOptions: Array.isArray(product.packOptions) ? product.packOptions : [],
    variants: Array.isArray(product.variants) ? product.variants : [],
    tags: Array.isArray(product.tags) ? product.tags.map(cleanStoreCopy) : [],
    primaryTag: cleanStoreCopy(product.primaryTag || ''),
    isNewArrival: product.isNewArrival === true,
    isBestSelling: product.isBestSelling === true,
    isFeatured: product.isFeatured === true,
    isFreeDelivery: product.isFreeDelivery === true,
    featuredPriority: Number(product.featuredPriority || 0),
    seoTitle: cleanStoreCopy(product.seoTitle || ''),
    seoDescription: cleanStoreCopy(product.seoDescription || ''),
    seoKeywords: cleanStoreCopy(product.seoKeywords || ''),
    seoCanonicalUrl: product.seoCanonicalUrl || '',
    seoOgTitle: cleanStoreCopy(product.seoOgTitle || ''),
    seoOgDescription: cleanStoreCopy(product.seoOgDescription || ''),
    seoOgImage: product.seoOgImage || '',
    seoOgImageRatio: product.seoOgImageRatio || '1.91:1',
    seoOgImageFit: product.seoOgImageFit || 'cover',
  };
}

function toAdminProductRow(product) {
  return {
    id: product.id,
    _id: product._id,
    slug: product.slug,
    Name: cleanStoreCopy(product.Name),
    Price: Number(product.Price || 0),
    compareAtPrice: product.compareAtPrice != null ? Number(product.compareAtPrice) : null,
    Category: product.Category,
    Images: product.Images,
    StockStatus: product.StockStatus || 'Out of Stock',
    stockQuantity: Number(product.stockQuantity || 0),
    showOnStore: product.showOnStore !== false,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
    isNewArrival: product.isNewArrival === true,
    isBestSelling: product.isBestSelling === true,
    isFeatured: product.isFeatured === true,
    isFreeDelivery: product.isFreeDelivery === true,
    featuredPriority: Number(product.featuredPriority || 0),
    vendors: Array.isArray(product.vendors)
      ? product.vendors.map(normalizeVendorSnapshot).filter(Boolean)
      : [],
    discountPercentage: Number(product.discountPercentage || 0),
    isDiscounted: product.isDiscounted === true,
    discountedPrice: product.discountedPrice != null ? Number(product.discountedPrice) : null,
    packOptions: Array.isArray(product.packOptions) ? product.packOptions : [],
    variants: Array.isArray(product.variants) ? product.variants : [],
    tags: Array.isArray(product.tags) ? product.tags : [],
    primaryTag: product.primaryTag || '',
  };
}

/** Runs a product query and fills in the categories, in one trip to the database. Vendors are private: only admin lists ask for them. */
export async function loadProducts(query, categoriesPromise = getCategoryIndex(), { withVendors = false } = {}) {
  const [found, categories] = await Promise.all([query.lean(), categoriesPromise]);
  const byId = new Map(categories.map((category) => [category._id, category]));

  return [found].flat().filter(Boolean).map((product) => ({
    ...serializeProduct({
      ...product,
      Category: [product.Category].flat().map((id) => byId.get(String(id))).filter(Boolean),
    }),
    ...(withVendors ? { vendors: product.vendors } : null),
  }));
}

export const findProductCards = (filter) => Product.find({ showOnStore: true, ...filter }).select(PRODUCT_CARD_PROJECTION);

const LIVE_PRODUCTS_CAP = 250;

async function getLiveProductsRaw() {
  'use cache';
  cacheLife('foreverish');
  cacheTag(productTags.all, productTags.lists, categoryTags.all);

  return measureDataAccess('getLiveProductsRaw', async () => {
    await mongooseConnect();
    return loadProducts(findProductCards({}).sort({ createdAt: -1 }).limit(LIVE_PRODUCTS_CAP));
  });
}

/** The choices offered by the product form. */
export async function getProductFormOptions() {
  await mongooseConnect();
  const [categories, vendors] = await Promise.all([
    Category.find({
      slug: { $nin: ['special-offers', 'new-arrivals', 'featured', 'best-sellers'] },
    }).select('name').sort({ sortOrder: 1, name: 1 }).lean(),
    getVendors(),
  ]);

  return { categories: categories.map(({ _id, name }) => ({ _id: String(_id), name })), vendors };
}

export async function getProductsList({ category = 'all', search = '', sort = 'newest', page = 1, limit = 12, price = 'all', inStockOnly = false } = {}) {
  'use cache';
  if (search && String(search).trim()) {
    cacheLife('minutes');
  } else {
    cacheLife('foreverish');
  }
  cacheTag(productTags.all, productTags.lists, categoryTags.all);

  await mongooseConnect();

  const safeCategory = String(category || 'all').trim() || 'all';
  const safeSearch = String(search || '').trim();
  const safeSort = String(sort || 'newest').trim() || 'newest';
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 12));

  const query = { showOnStore: true };
  if (inStockOnly) query.StockStatus = { $ne: 'Out of Stock' };

  if (price === 'under300' || price === 'under-300' || price === 'dollar-store' || price === 'dollar') {
    query.Price = { $lt: 300 };
  } else if (price === 'under500') {
    query.Price = { $lt: 500 };
  } else if (price === 'under1000') {
    query.Price = { $lt: 1000 };
  } else if (price === '500-1500') {
    query.Price = { $gte: 500, $lte: 1500 };
  } else if (price === '1500-5000') {
    query.Price = { $gte: 1500, $lte: 5000 };
  } else if (price === 'above5000') {
    query.Price = { $gt: 5000 };
  }

  if (safeCategory === 'featured') {
    query.isFeatured = true;
  } else if (safeCategory === 'new-arrivals') {
    query.isNewArrival = true;
  } else if (safeCategory === 'best-selling') {
    query.isBestSelling = true;
  } else if (safeCategory === 'special-offers') {
    query.$and = [...(query.$and || []), activeDiscountMongoFilter()];
  } else if (safeCategory && safeCategory !== 'all') {
    const matchedCategory = findCategory(await getCategoryIndex(), safeCategory);
    if (!matchedCategory) {
      return {
        items: [],
        total: 0,
        page: safePage,
        limit: safeLimit,
        hasMore: false,
        totalPages: 0,
        activeCategory: safeCategory,
        searchTerm: safeSearch,
        sort: safeSort,
      };
    }
    query.Category = matchedCategory._id;
  }

  if (safeSort === 'limited-time') {
    query.$and = [...(query.$and || []), limitedTimeOfferMongoFilter()];
  }

  if (safeSearch) {
    const searchRegex = new RegExp(escapeRegex(safeSearch), 'i');
    const matchingCategoryIds = (await getCategoryIndex())
      .filter((category) => searchRegex.test(category.name) || searchRegex.test(category.slug))
      .map((category) => category._id);
    query.$or = [{ Name: searchRegex }];
    if (matchingCategoryIds.length > 0) {
      query.$or.push({ Category: { $in: matchingCategoryIds } });
    }
  }

  const sortQuery = (() => {
    if (safeSort === 'price-low') return { Price: 1, createdAt: -1 };
    if (safeSort === 'price-high') return { Price: -1, createdAt: -1 };
    if (safeSort === 'best-selling') return { isBestSelling: -1, createdAt: -1 };
    if (safeSort === 'featured') return { isFeatured: -1, featuredPriority: -1, createdAt: -1 };
    if (safeSort === 'deals') return { isDiscounted: -1, discountPercentage: -1, createdAt: -1 };
    if (safeSort === 'limited-time') return { discountEndsAt: 1, createdAt: -1 };
    if (safeSort === 'az') return { Name: 1, createdAt: -1 };
    if (safeSort === 'za') return { Name: -1, createdAt: -1 };
    return { createdAt: -1 };
  })();

  const skip = (safePage - 1) * safeLimit;

  const [items, total] = await Promise.all([
    loadProducts(findProductCards(query).sort(sortQuery).skip(skip).limit(safeLimit)),
    Product.countDocuments(query),
  ]);

  return {
    items: items.map(toProductCardItem),
    total,
    page: safePage,
    limit: safeLimit,
    hasMore: skip + safeLimit < total,
    totalPages: Math.ceil(total / safeLimit),
    activeCategory: safeCategory,
    searchTerm: safeSearch,
    sort: safeSort,
    price,
  };
}

/** Category and product shortcuts shown before the shopper types a search. */
export async function getSearchSuggestions() {
  'use cache';
  cacheLife('foreverish');
  cacheTag(productTags.all, productTags.lists, categoryTags.all);

  await mongooseConnect();

  const findTrending = (filter) =>
    Product.find({ showOnStore: { $ne: false }, ...filter }, 'Name slug')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean();

  const [categories, bestSellers] = await Promise.all([
    Category.find({}, 'name slug').sort({ sortOrder: 1, name: 1 }).limit(8).lean(),
    findTrending({ isBestSelling: true }),
  ]);
  const trending = bestSellers.length > 0 ? bestSellers : await findTrending({});

  return {
    categories: categories.map((category) => ({
      id: String(category._id),
      slug: category.slug || category.name,
      label: category.name,
      name: category.name,
    })),
    trending: trending.map((product) => ({
      _id: String(product._id),
      id: product.slug || String(product._id),
      slug: product.slug,
      Name: product.Name,
    })),
  };
}

function stripHtml(value) {
  return String(value || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatFeedPrice(value) {
  const amount = Number(value || 0);
  return `${amount.toFixed(2)} PKR`;
}

function getCatalogSiteUrl(siteUrlOverride = '') {
  const normalizedOverride = String(siteUrlOverride || '').trim();
  if (normalizedOverride && !/localhost|127\.0\.0\.1/i.test(normalizedOverride)) {
    return normalizedOverride.replace(/\/$/, '');
  }
  return getSiteUrl().replace(/\/$/, '');
}

function buildCatalogFeedItem(product, siteUrl, storeName) {
  const rawSlug = String(product.slug || product.customSlug || product._id || '').trim();
  const slug = rawSlug.startsWith('/') ? rawSlug.slice(1) : rawSlug;
  const productUrl = `${siteUrl}/products/${slug}`;
  const rawPrimaryImage = product.Images?.[0]?.url || `${siteUrl}/opengraph-image.png`;
  const primaryImage = rawPrimaryImage.startsWith('http')
    ? rawPrimaryImage
    : `${siteUrl}${rawPrimaryImage.startsWith('/') ? '' : '/'}${rawPrimaryImage}`;

  const additionalImages = (product.Images?.slice(1) || [])
    .map((image) => image?.url)
    .filter(Boolean)
    .map((url) => (url.startsWith('http') ? url : `${siteUrl}${url.startsWith('/') ? '' : '/'}${url}`));

  const categoryNames = getProductCategoryNames(product);
  const basePrice = Number(product.Price || 0);
  const salePrice = isStorefrontDiscountVisible(product) && product.discountedPrice != null
    ? Number(product.discountedPrice)
    : null;

  const isInStock = product.StockStatus === 'In Stock' || (!product.StockStatus && Number(product.Stock || 0) > 0);

  return {
    id: String(product._id),
    title: product.Name,
    description: stripHtml(product.shortDescription || `Buy ${product.Name} from ${storeName}.`),
    // Meta's spelling, used as is by the Facebook feeds. The Google feed converts it.
    availability: isInStock ? 'in stock' : 'out of stock',
    condition: 'new',
    price: formatFeedPrice(basePrice),
    salePrice: salePrice != null ? formatFeedPrice(salePrice) : null,
    link: productUrl,
    imageLink: primaryImage,
    additionalImageLinks: additionalImages,
    brand: storeName,
    productType: categoryNames.join(' > '),
  };
}

export async function getProductBySlug(slug) {
  'use cache';
  cacheLife('foreverish');

  const safeSlug = String(slug || '').trim();
  if (!safeSlug) return null;

  let decodedSlug = safeSlug;
  try {
    decodedSlug = decodeURIComponent(safeSlug).trim();
  } catch {}
  const hyphenated = decodedSlug.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-');

  cacheTag(productTags.all, productTags.detail(safeSlug), productTags.detail(decodedSlug), productTags.detail(hyphenated));

  // Links may carry the slug in another case, with spaces, or as a database id.
  const slugs = [...new Set([safeSlug, safeSlug.toLowerCase(), decodedSlug, decodedSlug.toLowerCase(), hyphenated])].filter(Boolean);
  const matchExactly = (value) => new RegExp(`^${escapeRegex(value)}$`, 'i');
  const findOne = async (filter) => {
    const [product] = await loadProducts(
      Product.findOne({ ...filter, showOnStore: { $ne: false } }).select(PRODUCT_DETAIL_PROJECTION),
    );
    return product;
  };

  try {
    return await measureDataAccess(`getProductBySlug(${safeSlug})`, async () => {
      await mongooseConnect();

      const objectId = slugs.find((value) => /^[0-9a-f]{24}$/i.test(value));
      const product =
        (await findOne({ slug: { $in: slugs } })) ||
        (objectId && (await findOne({ _id: objectId }))) ||
        (await findOne({ slug: matchExactly(safeSlug) })) ||
        (decodedSlug.length > 2 && (await findOne({ Name: matchExactly(decodedSlug) })));

      return product ? toProductDetailView(product) : null;
    });
  } catch (error) {
    console.error(`❌ [DATA] getProductBySlug failed for "${safeSlug}":`, error.message);
    throw error;
  }
}

/** The product page reads the product in several sections; this shares one lookup. Shows the 404 page for an unknown product. */
export const getProductForPage = cache(async (slug) => {
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  return product;
});

/** Fast indexed existence check for /api/store-path so 404 probes avoid full-detail projections and regex scans. */
export async function productSlugExists(slug) {
  'use cache';
  cacheLife('foreverish');

  const safeSlug = String(slug || '').trim();
  if (!safeSlug) return false;

  let decodedSlug = safeSlug;
  try {
    decodedSlug = decodeURIComponent(safeSlug).trim();
  } catch {}
  const hyphenated = decodedSlug.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-');

  cacheTag(productTags.all, productTags.detail(safeSlug), productTags.detail(decodedSlug), productTags.detail(hyphenated));

  const slugs = [...new Set([safeSlug, safeSlug.toLowerCase(), decodedSlug, decodedSlug.toLowerCase(), hyphenated])].filter(Boolean);
  await mongooseConnect();

  const hit = await Product.exists({ slug: { $in: slugs }, showOnStore: { $ne: false } });
  if (hit) return true;

  const objectId = slugs.find((value) => /^[0-9a-f]{24}$/i.test(value));
  if (objectId) {
    return Boolean(await Product.exists({ _id: objectId, showOnStore: { $ne: false } }));
  }
  return false;
}

/** The address part of every product customers can open, for the quick check in proxy.js. */
export async function getStoreProductSlugs() {
  'use cache';
  cacheTag(productTags.all, productTags.lists);

  try {
    await mongooseConnect();
    const products = await Product.find({ showOnStore: true }).select({ slug: 1, _id: 0 }).lean();
    cacheLife('foreverish');
    return products.map((product) => product.slug).filter(Boolean);
  } catch (error) {
    console.error('[DATA] getStoreProductSlugs failed:', error.message);
    cacheLife('minutes'); // Try the database again soon.
    return [];
  }
}

/** Every product shown in the store, for the sitemap, which caches the result. */
export async function getSitemapProducts() {
  await mongooseConnect();
  return Product.find({ showOnStore: true }).select('slug updatedAt').lean();
}

export async function getProductPrerenderParams(limit = 1) {
  'use cache';
  cacheLife('foreverish');
  cacheTag(productTags.all);

  const safeLimit = Math.max(1, Number(limit) || 1);

  try {
    await mongooseConnect();
  const products = await Product.find({ showOnStore: true })
    .sort({ createdAt: -1 })
    .select('slug')
      .limit(safeLimit)
      .lean();

    const params = products
      .map((product) => String(product?.slug || '').trim())
      .filter(Boolean)
      .map((id) => ({ id }));

    return params.length > 0 ? params : [{ id: '__placeholder__' }];
  } catch (error) {
    console.error('❌ [DATA] getProductPrerenderParams failed:', error.message);
    return [{ id: '__placeholder__' }];
  }
}

export async function getRelatedProducts({ category = '', excludeSlug = '', limit = 8 } = {}) {
  'use cache';
  cacheLife('foreverish');
  cacheTag(productTags.all, categoryTags.all);

  await mongooseConnect();

  const filter = { slug: { $ne: excludeSlug } };
  if (category) {
    const matchedCategory = findCategory(await getCategoryIndex(), category);
    if (!matchedCategory) return [];
    filter.Category = matchedCategory._id;
  }

  const products = await loadProducts(findProductCards(filter).sort({ createdAt: -1 }).limit(limit));
  return products.map(toProductCardItem);
}

export async function getCatalogFeed(siteUrlOverride = '') {
  'use cache';
  cacheLife('foreverish');
  cacheTag(productTags.all, productTags.lists, settingsTags.all, categoryTags.all);

  return measureDataAccess('getCatalogFeed', async () => {
    const siteUrl = getCatalogSiteUrl(siteUrlOverride);
    const [products, settings] = await Promise.all([
      getLiveProductsRaw(),
      getSettingsRaw(),
    ]);

    const items = products.map((product) => buildCatalogFeedItem(product, siteUrl, settings.storeName));

    return {
      generatedAt: new Date().toISOString(),
      storeName: settings.storeName,
      currency: 'PKR',
      items,
    };
  });
}

/** Categories straight from the database, for admin screens that must show the latest edit. */
async function findLiveCategories() {
  await mongooseConnect();
  return Category.find({}, 'name slug bgColor').sort({ sortOrder: 1, name: 1 }).lean();
}

export async function getAdminProductCategoryOptions() {
  const categories = await findLiveCategories();

  return categories.map((category) => ({
    _id: String(category._id),
    id: category.slug || normalizeCategoryId(category.name),
    label: cleanStoreCopy(category.name),
  }));
}

export async function getAdminProductsPage({
  search = '',
  status = 'all',
  stock = 'all',
  category = 'all',
  sort = 'newest',
  page = 1,
  limit = 12,
  lowStockThreshold = 5,
} = {}) {
  await mongooseConnect();

  const safeSearch = String(search || '').trim();
  const safeStatus = String(status || 'all').trim() || 'all';
  const safeStock = String(stock || 'all').trim() || 'all';
  const safeCategory = String(category || 'all').trim() || 'all';
  const safeSort = String(sort || 'newest').trim() || 'newest';
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.max(1, Number(limit) || 12);
  const threshold = Math.max(0, Number(lowStockThreshold) || 5);

  const categoriesPromise = findLiveCategories().then((categories) =>
    categories.map((category) => ({ ...category, _id: String(category._id) })),
  );
  const query = {};

  if (safeStatus === 'live') query.showOnStore = true;
  if (safeStatus === 'draft') query.showOnStore = false;

  if (safeStock === 'in-stock') query.StockStatus = 'In Stock';
  if (safeStock === 'out-of-stock') query.StockStatus = { $ne: 'In Stock' };
  if (safeStock === 'low-stock') query.stockQuantity = { $lte: threshold };

  if (safeCategory === 'special-offers') {
    query.isDiscounted = true;
  } else if (safeCategory !== 'all') {
    const matchedCategory = (await categoriesPromise).find(
      (entry) => (entry.slug || normalizeCategoryId(entry.name)) === safeCategory || entry._id === safeCategory,
    );

    if (!matchedCategory?._id) {
      return {
        items: [],
        total: 0,
        page: safePage,
        limit: safeLimit,
        totalPages: 0,
        hasMore: false,
        searchTerm: safeSearch,
        status: safeStatus,
        stock: safeStock,
        category: safeCategory,
        sort: safeSort,
        summary: {
          totalProducts: 0,
          liveProducts: 0,
          draftProducts: 0,
        },
      };
    }

    query.Category = matchedCategory._id;
  }

  if (safeSearch) {
    const searchRegex = new RegExp(escapeRegex(safeSearch), 'i');
    const matchingCategoryIds = (await categoriesPromise)
      .filter((entry) => searchRegex.test(entry.name || '') || searchRegex.test(entry.slug || ''))
      .map((entry) => entry._id);
    query.$or = [
      { Name: searchRegex },
      { 'vendors.name': searchRegex },
      { 'vendors.shopNumber': searchRegex },
    ];

    if (matchingCategoryIds.length > 0) {
      query.$or.push({ Category: { $in: matchingCategoryIds } });
    }

    if ('special offers'.includes(safeSearch.toLowerCase()) || 'special-offers'.includes(safeSearch.toLowerCase())) {
      query.$or.push({ isDiscounted: true });
    }
  }

  const sortQuery = (() => {
    if (safeSort === 'oldest') return { createdAt: 1 };
    if (safeSort === 'updated') return { updatedAt: -1, createdAt: -1 };
    if (safeSort === 'price-high') return { Price: -1, createdAt: -1 };
    if (safeSort === 'price-low') return { Price: 1, createdAt: -1 };
    if (safeSort === 'name') return { Name: 1, createdAt: -1 };
    return { createdAt: -1 };
  })();

  const skip = (safePage - 1) * safeLimit;

  const [items, total, totalProducts, liveProducts] = await Promise.all([
    loadProducts(
      Product.find(query).select(PRODUCT_ADMIN_PROJECTION).sort(sortQuery).skip(skip).limit(safeLimit),
      categoriesPromise,
      { withVendors: true },
    ).then((products) => products.map(toAdminProductRow)),
    Product.countDocuments(query),
    Product.countDocuments(),
    Product.countDocuments({ showOnStore: true }),
  ]);

  return {
    items,
    total,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.ceil(total / safeLimit),
    hasMore: skip + safeLimit < total,
    searchTerm: safeSearch,
    status: safeStatus,
    stock: safeStock,
    category: safeCategory,
    sort: safeSort,
    summary: {
      totalProducts,
      liveProducts,
      draftProducts: Math.max(0, totalProducts - liveProducts),
    },
  };
}

export async function getAdminTopProductsPage({ page = 1, limit = 20 } = {}) {
  await mongooseConnect();

  const skip = (Math.max(1, Number(page)) - 1) * limit;
  const limitNumber = Math.max(1, Number(limit));

  const [aggregationResult] = await Order.aggregate([
    { $unwind: '$items' },
    {
      $match: {
        'items.productId': { $ne: 'unknown-default' },
        'items.name': { $ne: 'Unknown item' },
      },
    },
    {
      $group: {
        _id: '$items.productId',
        name: { $first: '$items.name' },
        image: { $first: '$items.image' },
        totalSold: { $sum: '$items.quantity' },
        revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }
      },
    },
    {
      $facet: {
        items: [
          { $sort: { totalSold: -1 } },
          { $skip: skip },
          { $limit: limitNumber },
        ],
        totalCount: [
          { $count: 'count' }
        ]
      }
    }
  ]);

  const items = aggregationResult?.items || [];
  const total = aggregationResult?.totalCount?.[0]?.count || 0;

  if (items.length > 0) {
    const productIds = items.map(item => item._id);
    const objectIds = [];
    const slugs = [];
    for (const id of productIds) {
      if (id && id.length === 24 && /^[0-9a-fA-F]{24}$/.test(id)) {
        objectIds.push(id);
      } else if (id) {
        slugs.push(id);
      }
    }
    
    const query = [];
    if (objectIds.length > 0) query.push({ _id: { $in: objectIds } });
    if (slugs.length > 0) query.push({ slug: { $in: slugs } });

    const products = query.length > 0 
      ? await Product.find({ $or: query }).select('showOnStore StockStatus Price slug').lean() 
      : [];
      
    const productMap = products.reduce((acc, p) => {
      acc[p._id.toString()] = p;
      if (p.slug) acc[p.slug] = p;
      return acc;
    }, {});

    for (const item of items) {
      const p = productMap[item._id?.toString()];
      item.showOnStore = p ? p.showOnStore : false;
      item.StockStatus = p ? p.StockStatus : 'Unknown';
      item.currentPrice = p ? p.Price : 0;
      item.actualProductId = p ? p._id.toString() : item._id?.toString();
    }
  }

  return {
    items: items.map(item => ({
      ...item,
      _id: item._id?.toString()
    })),
    total,
    page: Math.max(1, Number(page)),
    limit: limitNumber,
    totalPages: Math.ceil(total / limitNumber),
  };
}

export async function getAdminStockRequests({ page = 1, limit = 20, status = 'all', productSearch = '' } = {}) {
  await mongooseConnect();

  const query = {};
  if (status !== 'all') {
    query.status = status;
  }
  if (productSearch) {
    query.productName = { $regex: escapeRegex(productSearch), $options: 'i' };
  }
  
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.max(1, Number(limit) || 20);
  const skip = (safePage - 1) * safeLimit;
  
  const [items, total] = await Promise.all([
    StockRequest.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .lean(),
    StockRequest.countDocuments(query),
  ]);
  
  return {
    items: items.map(item => ({
      ...item,
      _id: item._id.toString(),
      productId: item.productId?.toString(),
      createdAt: item.createdAt ? item.createdAt.toISOString() : null,
      updatedAt: item.updatedAt ? item.updatedAt.toISOString() : null,
    })),
    total,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.ceil(total / safeLimit),
  };
}

/** Finds a product by id or by slug, in the spellings a link may carry. */
export function resolveProductQuery(id) {
  const rawId = String(id || '').trim();
  if (!rawId) return { _id: null };

  let decoded = rawId;
  try {
    decoded = decodeURIComponent(rawId).trim();
  } catch {}

  const hyphenCandidate = decoded.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-');
  const candidates = Array.from(new Set([rawId, decoded, rawId.toLowerCase(), decoded.toLowerCase(), hyphenCandidate])).filter(Boolean);

  const validObjectIds = candidates
    .filter((val) => mongoose.Types.ObjectId.isValid(val) && val.length === 24 && String(new mongoose.Types.ObjectId(val)) === val)
    .map((val) => new mongoose.Types.ObjectId(val));

  if (validObjectIds.length > 0) {
    return { $or: [{ _id: { $in: validObjectIds } }, { slug: { $in: candidates } }] };
  }

  return { slug: { $in: candidates } };
}

const EDITABLE_PRODUCT_FIELDS = 'Name Description shortDescription bulletPoints specifications seoTitle seoDescription seoKeywords seoCanonicalUrl seoOgTitle seoOgDescription seoOgImage seoOgImageRatio seoOgImageFit Price compareAtPrice Images Category StockStatus slug showOnStore createdAt updatedAt stockQuantity discountPercentage isDiscounted discountedPrice isNewArrival isBestSelling isFeatured isFreeDelivery featuredPriority packOptions variants tags primaryTag';

const PRODUCT_LIST_FIELDS = 'Name shortDescription seoTitle seoDescription seoKeywords seoCanonicalUrl seoOgTitle seoOgDescription seoOgImage seoOgImageRatio seoOgImageFit Price compareAtPrice Images Category StockStatus slug showOnStore createdAt updatedAt stockQuantity discountPercentage isDiscounted discountedPrice isNewArrival isBestSelling packOptions tags primaryTag';

function toProductRecord({ Image, ImageURL, vendors, ...product }, categoryById) {
  return {
    ...product,
    _id: product._id.toString(),
    id: product.slug || product._id.toString(),
    Category: getProductCategories({
      Category: [product.Category].flat().map((id) => categoryById.get(String(id))).filter(Boolean),
    }),
    Images: normalizeProductImages(product.Images),
  };
}

const findCategoriesById = async () => {
  const categories = await Category.find({}, 'name slug bgColor').lean();
  return new Map(categories.map((category) => [String(category._id), category]));
};

/** The product for the admin form, or the 404 page. Vendors hold purchase prices and phone numbers: never send this to shoppers. */
export async function getProductForEditor(id) {
  const product = await getEditableProduct(id);
  if (!product) notFound();

  const { vendors, discountType, discountEndsAt } =
    (await Product.findById(product._id).select('vendors discountType discountEndsAt').lean()) || {};
  return {
    ...product,
    vendorAssignments: (vendors || []).map(normalizeVendorSnapshot).filter((vendor) => vendor?.vendorId)
      .map(({ vendorId, vendorProductName, vendorPrice }) => ({ vendorId, vendorProductName, vendorPrice: vendorPrice ?? '' })),
    discountType: resolveDiscountType({ ...product, discountType }),
    discountEndsAt: discountEndsAt ? new Date(discountEndsAt).toISOString() : null,
  };
}

/** One product straight from the database, or null. Also served by the public GET /api/products/[id]. */
export async function getEditableProduct(id) {
  await mongooseConnect();

  const [exactMatch, categoryById] = await Promise.all([
    Product.findOne(resolveProductQuery(id)).select(EDITABLE_PRODUCT_FIELDS).lean(),
    findCategoriesById(),
  ]);
  let product = exactMatch;

  if (!product && typeof id === 'string' && id.trim()) {
    product = await Product.findOne({ slug: { $regex: new RegExp(`^${escapeRegex(id.trim())}$`, 'i') } })
      .select(EDITABLE_PRODUCT_FIELDS)
      .lean();
  }

  return product ? JSON.parse(JSON.stringify(toProductRecord(product, categoryById))) : null;
}

/** Newest products straight from the database. Hidden ones only with includeHidden. */
export async function getProductRecordsPage({ search = '', page = 1, limit = 24, includeHidden = false } = {}) {
  await mongooseConnect();

  const skip = (page - 1) * limit;
  const filter = {};
  if (!includeHidden) filter.showOnStore = true;
  if (search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ Name: regex }, { shortDescription: regex }, { tags: regex }, { primaryTag: regex }];
  }

  // Omit heavy markdown 'Description' to avoid massive payload transfer; shortDescription is preserved
  const [products, total, categoryById] = await Promise.all([
    Product.find(filter).select(PRODUCT_LIST_FIELDS).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Product.countDocuments(filter),
    findCategoriesById(),
  ]);

  return {
    data: products.map((product) => toProductRecord(product, categoryById)),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasMore: skip + products.length < total,
    },
  };
}

/** Product picker in the admin: newest products, or the ones matching the typed words. */
export async function searchAdminCatalog({ query: searchTerm = '', limit = 40 } = {}) {
  await mongooseConnect();

  const query = {};
  if (searchTerm) {
    const safe = escapeRegex(searchTerm);
    query.$or = [
      { Name: { $regex: safe, $options: 'i' } },
      { slug: { $regex: safe, $options: 'i' } },
    ];
  }

  const products = await Product.find(query)
    .select('Name Price discountedPrice isDiscounted Images slug Category StockStatus isFeatured featuredPriority discountPercentage')
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  return products.map((p) => ({
    _id: String(p._id),
    Name: p.Name || '',
    Price: Number(p.Price || 0),
    discountedPrice: p.discountedPrice != null ? Number(p.discountedPrice) : null,
    isDiscounted: p.isDiscounted === true,
    discountPercentage: Number(p.discountPercentage || 0),
    StockStatus: p.StockStatus || 'In Stock',
    // The pickers show one image, so the rest of the gallery is not sent.
    Images: [getPrimaryProductImage(p)].filter(Boolean),
    slug: p.slug || '',
    isFeatured: p.isFeatured === true,
    featuredPriority: Number(p.featuredPriority || 0),
  }));
}

/** Live products with a discount, for the campaigns screen. */
export async function getDiscountedProducts() {
  await mongooseConnect();

  const products = await Product.find({
    showOnStore: true,
    $or: [{ isDiscounted: true }, { discountPercentage: { $gt: 0 } }],
  })
    .select('Name Price discountPercentage isDiscounted discountedPrice Images slug StockStatus')
    .sort({ discountPercentage: -1, updatedAt: -1 })
    .lean();

  return products.map((p) => ({
    _id: p._id.toString(),
    id: p.slug || p._id.toString(),
    Name: p.Name || '',
    Price: Number(p.Price || 0),
    discountPercentage: Number(p.discountPercentage || 0),
    isDiscounted: p.isDiscounted === true || Number(p.discountPercentage || 0) > 0,
    StockStatus: p.StockStatus || 'In Stock',
    Images: normalizeProductImages(p.Images),
    slug: p.slug || p._id.toString(),
  }));
}

/** Featured products in the order the admin gave them. */
export async function getFeaturedProducts() {
  await mongooseConnect();

  const products = await Product.find({ isFeatured: true })
    .select('Name Price Images slug isFeatured featuredPriority StockStatus')
    .sort({ featuredPriority: -1, createdAt: -1 })
    .lean();

  return products.map((p) => ({
    _id: p._id.toString(),
    id: p.slug || p._id.toString(),
    Name: p.Name || '',
    Price: Number(p.Price || 0),
    StockStatus: p.StockStatus || 'In Stock',
    Images: normalizeProductImages(p.Images),
    slug: p.slug || p._id.toString(),
    featuredPriority: Number(p.featuredPriority || 0),
    isFeatured: p.isFeatured === true,
  }));
}

export const LIMITED_OFFERS_MAX = 10;
const LIMITED_OFFER_FIELDS = 'Name Price slug discountPercentage discountType discountEndsAt isDiscounted';

function toLimitedOffer(product) {
  const active = isDiscountActive(product);
  return {
    _id: product._id.toString(),
    Name: product.Name || '',
    Price: Number(product.Price || 0),
    slug: product.slug || product._id.toString(),
    discountPercentage: Number(product.discountPercentage || 0),
    discountType: product.discountType || 'none',
    discountEndsAt: product.discountEndsAt ? new Date(product.discountEndsAt).toISOString() : null,
    active,
    expired: product.discountType === 'time-based' && !active,
  };
}

/** The given products as limited-time offers, in the given order. */
export async function getLimitedOfferProducts(ids) {
  const objectIds = ids.filter(Boolean);
  if (objectIds.length === 0) return [];

  await mongooseConnect();
  const products = await Product.find({ _id: { $in: objectIds } }).select(LIMITED_OFFER_FIELDS).lean();
  const byId = new Map(products.map((product) => [String(product._id), product]));
  return ids.map((id) => byId.get(String(id))).filter(Boolean).map(toLimitedOffer);
}

/** The limited-time offers chosen for the home page. */
export async function getLimitedOffers() {
  await mongooseConnect();

  const settings = await Settings.findOne({ singletonKey: 'site-settings' }).select('limitedOfferProductIds').lean();
  const productIds = Array.isArray(settings?.limitedOfferProductIds)
    ? settings.limitedOfferProductIds.map(String).slice(0, LIMITED_OFFERS_MAX)
    : [];
  return { productIds, selected: await getLimitedOfferProducts(productIds) };
}

/** Flash-sale products whose name contains the typed words. */
export async function searchLimitedOffers(searchTerm) {
  if (!searchTerm) return [];

  await mongooseConnect();
  const products = await Product.find({
    showOnStore: true,
    discountType: 'time-based',
    Name: new RegExp(escapeRegex(searchTerm), 'i'),
  })
    .select(LIMITED_OFFER_FIELDS)
    .sort({ discountEndsAt: 1 })
    .limit(12)
    .lean();
  return products.map(toLimitedOffer);
}

function toWishlistItem(product) {
  return {
    _id: product._id.toString(),
    id: product.slug || product._id.toString(),
    slug: product.slug || product._id.toString(),
    Name: product.Name || '',
    Price: Number(product.Price || 0),
    discountedPrice: product.discountedPrice != null ? Number(product.discountedPrice) : null,
    discountPercentage: Number(product.discountPercentage || 0),
    isDiscounted: product.isDiscounted === true,
    Images: normalizeProductImages(product.Images).slice(0, 2).map(({ url }) => ({ url })),
    Category: Array.isArray(product.Category) ? product.Category : product.Category ? [product.Category] : [],
    StockStatus: product.StockStatus || 'Out of Stock',
    showOnStore: product.showOnStore !== false,
  };
}

/** The saved products of a user record, leaving out the ones that are no longer in the store. */
export async function getWishlistPayload(user) {
  const wishlistIds = Array.isArray(user?.wishlist) ? user.wishlist.map((id) => String(id)) : [];
  if (wishlistIds.length === 0) return { ids: [], items: [] };

  await mongooseConnect();
  const products = await Product.find({ _id: { $in: wishlistIds }, showOnStore: true })
    .select('Name Price Images slug StockStatus discountPercentage isDiscounted discountedPrice')
    .lean();

  const productMap = new Map(products.map((product) => [product._id.toString(), toWishlistItem(product)]));
  const items = wishlistIds.map((id) => productMap.get(id)).filter(Boolean);

  return { ids: items.map((item) => item._id), items };
}

/** Pass the email of the signed-in user, never one sent by the browser. */
export async function getWishlist(email) {
  await mongooseConnect();
  return getWishlistPayload(await User.findOne({ email: normalizeEmail(email) }).select('wishlist').lean());
}
