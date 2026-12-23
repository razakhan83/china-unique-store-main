'use server';

import mongoose from 'mongoose';
import { getServerSession } from 'next-auth';
import { revalidatePath, revalidateTag, updateTag } from 'next/cache';
import { headers } from 'next/headers';
import { z } from 'zod';

import { dashboardTags } from '@/features/dashboard/dashboard-cache';
import { homeTags } from '@/features/home/home-cache';
import { productTags } from '@/features/product/product-cache';
import { getProductCategories } from '@/features/product/product-categories';
import { isDiscountActive, normalizeDiscountInput } from '@/features/product/product-discount';
import { normalizeProductImages } from '@/features/product/product-images';
import {
  getProductsList,
  getWishlistPayload,
  LIMITED_OFFERS_MAX,
  resolveProductQuery,
} from '@/features/product/product-queries';
import { refreshProduct } from '@/features/product/product-refresh';
import { generateProductSeo } from '@/features/product/product-seo-generator';
import { formatSeoKeywords } from '@/features/product/product-seo-keywords';
import { settingsTags } from '@/features/settings/settings-cache';
import { normalizeEmail, normalizePhone } from '@/features/user/user-admin-emails';
import { authOptions } from '@/features/user/user-auth';
import { DEMO_MODE_MESSAGE, getAdminSession, NO_PERMISSION_MESSAGE } from '@/features/user/user-guards';
import { hasPermission } from '@/features/user/user-permissions';
import { buildProductVendorSnapshots, normalizeVendorSnapshot } from '@/features/vendor/vendor-queries';
import mongooseConnect from '@/lib/mongooseConnect';
import { checkRateLimit } from '@/lib/rateLimit';
import { ensureProductImagesBlur } from '@/lib/serverImageBlur';
import Category from '@/models/Category';
import Order from '@/models/Order';
import Product from '@/models/Product';
import Settings from '@/models/Settings';
import StockRequest from '@/models/StockRequest';
import User from '@/models/User';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SETTINGS_KEY = 'site-settings';
const STOCK_STATUSES = ['In Stock', 'Out of Stock'];
const RATE_LIMIT_MESSAGE = 'Too many requests. Please slow down and try again shortly.';

const moreProductsSchema = z.object({
  category: z.coerce.string().max(200).default('all'),
  search: z.coerce.string().max(500).default(''),
  sort: z.coerce.string().max(50).default('newest'),
  price: z.coerce.string().max(50).default('all'),
  inStockOnly: z.boolean().default(false),
  page: z.coerce.number().int().min(1).default(2),
  limit: z.coerce.number().int().min(1).max(48).default(20),
});

const restockRequestSchema = z.object({
  productId: z.string('Product is required.').trim().min(1, 'Product is required.').max(100, 'Product not found.'),
  email: z.string().max(254, 'Please enter a valid email address.').nullish(),
  whatsappNumber: z.string().max(40, 'Please enter a valid WhatsApp number.').nullish(),
});

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

const fail = (error) => ({ success: false, error });

/** For actions open to everyone: true when this visitor calls one too often. */
async function isRateLimited(name, limit) {
  const requestHeaders = await headers();
  const ip =
    requestHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    requestHeaders.get('x-real-ip') ||
    'anonymous';
  return !checkRateLimit(`${name}_${ip}`, { limit, windowMs: 60000 }).allowed;
}

/** The same plain data a JSON request or response would carry: no undefined, NaN, ids or dates. */
const toPlain = (value) => JSON.parse(JSON.stringify(value ?? null));

/** Error message when the caller may not change products, or null. */
async function getEditError() {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, 'editProducts')) return 'Unauthorized Access';
  if (session.user?.isDemo) return DEMO_MODE_MESSAGE;
  return null;
}

/** The checks requireApiAdmin makes for route handlers. Error message, or null. */
async function getAdminError(permission) {
  const session = await getAdminSession();
  if (!session?.user?.isAdmin || session.user.isDemo) return 'Unauthorized';
  if (!hasPermission(session, permission)) return NO_PERMISSION_MESSAGE;
  return null;
}

const slugify = (text) =>
  (text || '')
    .toString()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');

function slugifyClone(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const isTrue = (value) => value === true || value === 'true';
const isNotFalse = (value) => value !== false && value !== 'false';
const trimmedText = (value) => (typeof value === 'string' ? value.trim() : '');
const listOrEmpty = (value) => (Array.isArray(value) ? value : []);
const toObjectIds = (value) => listOrEmpty(value).map(String).filter((id) => mongoose.Types.ObjectId.isValid(id));

/** Everything that shows a product after it was edited: its page, the lists, the home page and the dashboard. */
function refreshEditedProduct(product, previousSlug = null) {
  refreshProduct(product, { previousSlug, everyPage: product?.showOnStore === false });
  for (const key of new Set([previousSlug, product?.slug, product?._id?.toString()])) {
    if (key) revalidatePath(`/products/${key}`);
  }
  updateTag(dashboardTags.all);
  updateTag(homeTags.storefront);
  updateTag(homeTags.sections);

  // Also revalidate generic paths just in case
  revalidatePath('/admin/products');
  revalidatePath('/products');
  revalidatePath('/');
}

function setProductFields(query, fields) {
  return Product.findOneAndUpdate(
    query,
    { $set: fields },
    { new: true, runValidators: false, strict: false },
  ).lean();
}

async function keepExistingCategories(values) {
  const categoryIds = toObjectIds(values);
  const categories = await Category.find({ _id: { $in: categoryIds } }, '_id').lean();
  const validIds = new Set(categories.map((category) => category._id.toString()));
  return categoryIds.filter((id) => validIds.has(id));
}

function toSavedProduct(product) {
  const plain = product.toObject();
  return toPlain({
    ...plain,
    _id: product._id.toString(),
    id: product.slug || product._id.toString(),
    Category: getProductCategories(plain),
    Images: normalizeProductImages(product.Images),
    vendors: Array.isArray(product.vendors) ? product.vendors.map(normalizeVendorSnapshot).filter(Boolean) : [],
  });
}

// ---------------------------------------------------------------------------
// Admin: one product
// ---------------------------------------------------------------------------

export async function getProductDetailsAction(productId) {
  try {
    const session = await getServerSession(authOptions);
    if (!hasPermission(session, 'viewProducts')) return { success: false, error: 'Unauthorized access' };

    await mongooseConnect();
    const product = await Product.findById(String(productId)).populate('Category').lean();
    if (!product) return { success: false, error: 'Product not found' };

    return { success: true, product: toPlain(product) };
  } catch (error) {
    console.error('getProductDetailsAction error:', error);
    return { success: false, error: error.message };
  }
}

export async function createProductAction(payload) {
  try {
    const accessError = await getEditError();
    if (accessError) return fail(accessError);

    await mongooseConnect();

    const body = toPlain(payload);
    const { Name, Price, Images, StockStatus, compareAtPrice } = body;

    if (!Name || !Price || !body.Category) {
      return fail('Please provide Name, Price, and Category');
    }

    if (!Images || !Array.isArray(Images) || Images.length === 0) {
      return fail('Please provide at least one product image');
    }

    const categoryArray = await keepExistingCategories([body.Category].flat().filter(Boolean));
    if (categoryArray.length === 0) {
      return fail('Please provide valid categories');
    }

    // Auto-generate slug if missing or empty
    let uniqueSlug = trimmedText(body.slug) || slugify(Name);
    const baseSlug = slugify(Name);
    let counter = 1;

    while (await Product.exists({ slug: uniqueSlug })) {
      uniqueSlug = `${baseSlug}-${counter}`;
      counter++;
    }

    const normalizedPrice = Number(Price);
    const normalizedCompareAtPrice = compareAtPrice === '' || compareAtPrice == null ? null : Number(compareAtPrice);
    const normalizedStockQuantity = Math.max(0, Number(body.stockQuantity) || 0);
    const discountInput = normalizeDiscountInput({
      price: normalizedPrice,
      discountPercentage: body.discountPercentage,
      discountType: body.discountType,
      discountEndsAt: body.discountEndsAt,
    });
    if (discountInput.error) return fail(discountInput.error);

    const quantityStatus = normalizedStockQuantity > 0 ? 'In Stock' : 'Out of Stock';
    const stockStatus = StockStatus === 'Out of Stock' || StockStatus === 'In Stock' ? StockStatus : quantityStatus;
    const normalizedImages = await ensureProductImagesBlur(normalizeProductImages(Images));
    const normalizedVendors = await buildProductVendorSnapshots(body.vendors);

    const product = await Product.create({
      Name,
      Description: body.Description,
      shortDescription: trimmedText(body.shortDescription),
      seoTitle: trimmedText(body.seoTitle),
      seoDescription: trimmedText(body.seoDescription),
      seoKeywords: formatSeoKeywords(body.seoKeywords),
      seoCanonicalUrl: trimmedText(body.seoCanonicalUrl),
      seoOgTitle: trimmedText(body.seoOgTitle),
      seoOgDescription: trimmedText(body.seoOgDescription),
      seoOgImage: typeof body.seoOgImage === 'string' && !body.seoOgImage.startsWith('data:') ? body.seoOgImage.trim() : '',
      seoOgImageRatio: body.seoOgImageRatio === '1:1' ? '1:1' : '1.91:1',
      seoOgImageFit: body.seoOgImageFit === 'contain' ? 'contain' : 'cover',
      Price: normalizedPrice,
      compareAtPrice: Number.isFinite(normalizedCompareAtPrice) ? normalizedCompareAtPrice : null,
      Images: normalizedImages,
      cloudinary_id: body.cloudinary_id,
      Category: categoryArray,
      stockQuantity: normalizedStockQuantity,
      StockStatus: stockStatus,
      slug: uniqueSlug, // Ensure slug is saved
      vendors: normalizedVendors,
      showOnStore: isNotFalse(body.showOnStore),
      discountPercentage: discountInput.discountPercentage,
      isDiscounted: discountInput.isDiscounted,
      discountedPrice: discountInput.discountedPrice,
      discountType: discountInput.discountType,
      discountEndsAt: discountInput.discountEndsAt,
      isNewArrival: isTrue(body.isNewArrival),
      isBestSelling: isTrue(body.isBestSelling),
      isFeatured: isTrue(body.isFeatured),
      isFreeDelivery: isTrue(body.isFreeDelivery),
      featuredPriority: Number(body.featuredPriority) || 0,
      packOptions: listOrEmpty(body.packOptions),
      variants: listOrEmpty(body.variants),
      tags: listOrEmpty(body.tags),
      primaryTag: body.primaryTag || '',
      bulletPoints: listOrEmpty(body.bulletPoints),
      specifications: listOrEmpty(body.specifications),
    });

    refreshProduct(product);
    updateTag(dashboardTags.all);
    updateTag(homeTags.storefront);
    updateTag(homeTags.sections);

    return { success: true, data: toSavedProduct(product) };
  } catch (error) {
    console.error('createProductAction error:', error.message);
    return { success: false, error: error.message };
  }
}

/** Saves the whole product form. */
export async function updateProductAction(id, payload) {
  try {
    const accessError = await getEditError();
    if (accessError) return fail(accessError);

    await mongooseConnect();

    const body = toPlain(payload);
    const existingProduct = await Product.findOne(resolveProductQuery(id));
    if (!existingProduct) return fail('Product not found');

    if (Object.keys(body).length === 1 && Object.hasOwn(body, 'showOnStore')) {
      existingProduct.showOnStore = isTrue(body.showOnStore);
      await existingProduct.save();
      refreshEditedProduct(existingProduct);
      return {
        success: true,
        data: { _id: existingProduct._id.toString(), showOnStore: existingProduct.showOnStore },
      };
    }

    if (Object.keys(body).length > 1) {
      if (!body.Name || !body.Price) return fail('Please provide Name and Price');
      if (!body.Images || !Array.isArray(body.Images) || body.Images.length === 0) {
        return fail('Please provide at least one product image');
      }
    }

    const categoryArray = await keepExistingCategories(
      Array.isArray(body.Category) ? body.Category : [body.Category].filter(Boolean),
    );
    if (categoryArray.length === 0) return fail('Please provide valid categories');

    const normalizedImages = await ensureProductImagesBlur(normalizeProductImages(body.Images));
    const normalizedVendors = await buildProductVendorSnapshots(body.vendors);
    const previousSlug = existingProduct.slug;
    const normalizedCompareAtPrice = body.compareAtPrice === '' || body.compareAtPrice == null
      ? null
      : Number(body.compareAtPrice);

    existingProduct.Name = body.Name;
    existingProduct.Description = body.Description;
    existingProduct.shortDescription = trimmedText(body.shortDescription);
    existingProduct.seoTitle = trimmedText(body.seoTitle);
    existingProduct.seoDescription = trimmedText(body.seoDescription);
    existingProduct.seoKeywords = formatSeoKeywords(body.seoKeywords);
    existingProduct.seoCanonicalUrl = trimmedText(body.seoCanonicalUrl);
    existingProduct.seoOgTitle = trimmedText(body.seoOgTitle);
    existingProduct.seoOgDescription = trimmedText(body.seoOgDescription);
    existingProduct.seoOgImage = typeof body.seoOgImage === 'string' && !body.seoOgImage.startsWith('data:') ? body.seoOgImage.trim() : '';
    existingProduct.seoOgImageRatio = body.seoOgImageRatio === '1:1' ? '1:1' : '1.91:1';
    existingProduct.seoOgImageFit = body.seoOgImageFit === 'contain' ? 'contain' : 'cover';
    existingProduct.Price = Number(body.Price);
    existingProduct.compareAtPrice = Number.isFinite(normalizedCompareAtPrice) ? normalizedCompareAtPrice : null;
    existingProduct.Images = normalizedImages;
    existingProduct.Category = categoryArray;
    existingProduct.vendors = normalizedVendors;
    existingProduct.packOptions = listOrEmpty(body.packOptions);
    existingProduct.variants = listOrEmpty(body.variants);
    existingProduct.set('tags', listOrEmpty(body.tags), { strict: false });
    existingProduct.set('primaryTag', body.primaryTag || '', { strict: false });
    existingProduct.set('bulletPoints', listOrEmpty(body.bulletPoints), { strict: false });
    existingProduct.set('specifications', listOrEmpty(body.specifications), { strict: false });
    // existingProduct.StockStatus is intentionally left alone here; handled by the Admin toggle.
    existingProduct.showOnStore = isNotFalse(body.showOnStore);

    // Marketing flags & delivery
    existingProduct.isNewArrival = isTrue(body.isNewArrival);
    existingProduct.isBestSelling = isTrue(body.isBestSelling);
    existingProduct.isFeatured = isTrue(body.isFeatured);
    if (body.isFreeDelivery !== undefined) {
      existingProduct.isFreeDelivery = isTrue(body.isFreeDelivery);
    }
    if (body.featuredPriority !== undefined) {
      existingProduct.featuredPriority = Number(body.featuredPriority) || 0;
    }

    const discountInput = normalizeDiscountInput({
      price: existingProduct.Price,
      discountPercentage: body.discountPercentage,
      discountType: body.discountType,
      discountEndsAt: body.discountEndsAt,
    });
    if (discountInput.error) return fail(discountInput.error);

    existingProduct.discountPercentage = discountInput.discountPercentage;
    existingProduct.isDiscounted = discountInput.isDiscounted;
    existingProduct.discountedPrice = discountInput.discountedPrice;
    existingProduct.discountType = discountInput.discountType;
    existingProduct.discountEndsAt = discountInput.discountEndsAt;

    await existingProduct.save();
    await existingProduct.populate({ path: 'Category', select: 'name slug bgColor' });
    refreshEditedProduct(existingProduct, previousSlug);

    return { success: true, data: toSavedProduct(existingProduct) };
  } catch (error) {
    console.error('updateProductAction error:', error);
    return { success: false, error: error.message };
  }
}

/** Changes only the stock, the marketing flags or the discount, whichever the payload holds. */
export async function patchProductAction(id, payload) {
  try {
    const accessError = await getEditError();
    if (accessError) return fail(accessError);

    await mongooseConnect();

    const body = toPlain(payload);
    const query = resolveProductQuery(id);

    if (body.stockQuantity !== undefined) {
      const nextQuantity = Math.max(0, Number(body.stockQuantity) || 0);
      const quantityStatus = nextQuantity > 0 ? 'In Stock' : 'Out of Stock';
      const nextStatus = body.StockStatus === 'In Stock' || body.StockStatus === 'Out of Stock'
        ? body.StockStatus
        : quantityStatus;

      const updatedProduct = await setProductFields(query, { stockQuantity: nextQuantity, StockStatus: nextStatus });
      if (!updatedProduct) return fail('Product not found');

      refreshEditedProduct(updatedProduct);
      return {
        success: true,
        data: {
          _id: updatedProduct._id.toString(),
          stockQuantity: Number(updatedProduct.stockQuantity || 0),
          StockStatus: updatedProduct.StockStatus,
        },
      };
    }

    // Handle StockStatus toggle
    if (body.StockStatus !== undefined) {
      if (!STOCK_STATUSES.includes(body.StockStatus)) return fail('Invalid stock status.');

      const updatedProduct = await setProductFields(query, { StockStatus: body.StockStatus });
      if (!updatedProduct) return fail('Product not found');

      refreshEditedProduct(updatedProduct);
      return {
        success: true,
        data: {
          _id: updatedProduct._id.toString(),
          StockStatus: updatedProduct.StockStatus,
          stockQuantity: Number(updatedProduct.stockQuantity || 0),
        },
      };
    }

    // Handle Marketing flags toggle
    if (body.isNewArrival !== undefined || body.isBestSelling !== undefined || body.isFeatured !== undefined || body.featuredPriority !== undefined) {
      const updateFields = {};
      if (body.isNewArrival !== undefined) updateFields.isNewArrival = isTrue(body.isNewArrival);
      if (body.isBestSelling !== undefined) updateFields.isBestSelling = isTrue(body.isBestSelling);
      if (body.isFeatured !== undefined) updateFields.isFeatured = isTrue(body.isFeatured);
      if (body.featuredPriority !== undefined) updateFields.featuredPriority = Number(body.featuredPriority) || 0;

      const updatedProduct = await setProductFields(query, updateFields);
      if (!updatedProduct) return fail('Product not found');

      refreshEditedProduct(updatedProduct);
      return {
        success: true,
        data: {
          _id: updatedProduct._id.toString(),
          isNewArrival: updatedProduct.isNewArrival,
          isBestSelling: updatedProduct.isBestSelling,
          isFeatured: updatedProduct.isFeatured,
          featuredPriority: updatedProduct.featuredPriority,
        },
      };
    }

    const existing = await Product.findOne(query).select('Price slug Name').lean();
    if (!existing) return fail('Product not found');

    const discountInput = normalizeDiscountInput({
      price: existing.Price,
      discountPercentage: body.discountPercentage,
      discountType: body.discountType,
      discountEndsAt: body.discountEndsAt,
    });
    if (discountInput.error) return fail(discountInput.error);

    const updatedProduct = await setProductFields(query, {
      discountPercentage: discountInput.discountPercentage,
      isDiscounted: discountInput.isDiscounted,
      discountedPrice: discountInput.discountedPrice,
      discountType: discountInput.discountType,
      discountEndsAt: discountInput.discountEndsAt,
    });
    if (!updatedProduct) return fail('Product not found');

    // Hard-flush all caches so the storefront reflects changes immediately
    refreshEditedProduct(updatedProduct);

    return {
      success: true,
      data: {
        _id: updatedProduct._id.toString(),
        discountPercentage: updatedProduct.discountPercentage,
        isDiscounted: updatedProduct.isDiscounted,
        discountedPrice: updatedProduct.discountedPrice ?? null,
      },
    };
  } catch (error) {
    console.error('patchProductAction error:', error);
    return { success: false, error: error.message };
  }
}

/** Saves the order of the featured products, first one on top. One call, because actions run one by one. */
export async function saveFeaturedOrderAction(productIds) {
  try {
    const accessError = await getEditError();
    if (accessError) return fail(accessError);

    await mongooseConnect();

    const ids = listOrEmpty(toPlain(productIds));
    const updatedProducts = await Promise.all(
      ids.map((id, index) => setProductFields(resolveProductQuery(id), { featuredPriority: ids.length - index })),
    );
    updatedProducts.filter(Boolean).forEach((product) => refreshEditedProduct(product));

    return { success: true };
  } catch (error) {
    console.error('saveFeaturedOrderAction error:', error);
    return { success: false, error: error.message };
  }
}

export async function toggleProductLiveAction(productId, nextValue) {
  try {
    const accessError = await getEditError();
    if (accessError) return { success: false, error: accessError };

    await mongooseConnect();

    const product = await Product.findById(String(productId)).lean();
    if (!product) return { success: false, error: 'Product not found' };

    const isLive = isTrue(nextValue);

    const updateResult = await Product.updateOne(
      { _id: product._id },
      { $set: { showOnStore: isLive } }
    );

    console.log(`toggleProductLiveAction: updated ${product._id} to ${isLive}. Matched: ${updateResult.matchedCount}, Modified: ${updateResult.modifiedCount}`);

    updateTag(productTags.all);
    if (product.slug) {
      updateTag(productTags.detail(product.slug));
    }
    updateTag(productTags.detail(product._id.toString()));
    updateTag(dashboardTags.all);
    updateTag(homeTags.sections);

    return { success: true, showOnStore: isLive };
  } catch (error) {
    console.error('toggleProductLiveAction error:', error);
    return { success: false, error: error.message };
  }
}

export async function deleteProductAction(productId) {
  try {
    const accessError = await getEditError();
    if (accessError) return { success: false, error: accessError };

    await mongooseConnect();

    const product = await Product.findById(String(productId)).lean();
    if (!product) return { success: false, error: 'Product not found' };

    const activeOrderCount = await Order.countDocuments({
      'items.productId': { $in: [product._id.toString(), product.slug].filter(Boolean) },
      status: { $in: ['Order Confirmed', 'In Process', 'Packed', 'Shipped', 'Out For Delivery'] },
      isDeleted: false,
      isDraft: false,
    });

    if (activeOrderCount > 0) {
      return {
        success: false,
        error: `Cannot delete product "${product.Name}" because it is in ${activeOrderCount} active unfulfilled order(s). Please fulfill or cancel those orders first, or turn off store visibility.`,
      };
    }

    await Product.findByIdAndDelete(product._id);

    updateTag(productTags.all);
    if (product.slug) {
      updateTag(productTags.detail(product.slug));
    }
    updateTag(productTags.detail(product._id.toString()));
    updateTag(dashboardTags.all);
    updateTag(homeTags.sections);

    return { success: true };
  } catch (error) {
    console.error('deleteProductAction error:', error);
    return { success: false, error: error.message };
  }
}

/** Copies a product as a hidden draft. */
export async function cloneProductAction(id) {
  try {
    const accessError = await getAdminError('editProducts');
    if (accessError) return { success: false, error: accessError };

    if (!id) return fail('Product ID is required.');

    await mongooseConnect();

    const original = await Product.findById(String(id)).lean();
    if (!original) return fail('Original product not found.');

    const cloneName = `Copy of ${original.Name}`;
    const baseSlug = slugifyClone(cloneName) || 'product-copy';
    let uniqueSlug = `${baseSlug}-${Date.now().toString(36)}`;

    // Ensure unique slug
    let slugExists = await Product.findOne({ slug: uniqueSlug }).lean();
    let counter = 1;
    while (slugExists) {
      uniqueSlug = `${baseSlug}-${Date.now().toString(36)}-${counter}`;
      slugExists = await Product.findOne({ slug: uniqueSlug }).lean();
      counter++;
    }

    const copyRows = (rows) => (Array.isArray(rows) ? rows.map((row) => ({ ...row })) : []);

    const clonedProduct = await Product.create({
      Name: cloneName,
      slug: uniqueSlug,
      Description: original.Description || '',
      shortDescription: original.shortDescription || '',
      bulletPoints: listOrEmpty(original.bulletPoints),
      specifications: listOrEmpty(original.specifications),
      seoTitle: original.seoTitle ? `Copy of ${original.seoTitle}` : '',
      seoDescription: original.seoDescription || '',
      seoKeywords: original.seoKeywords || '',
      seoCanonicalUrl: '',
      seoOgTitle: original.seoOgTitle ? `Copy of ${original.seoOgTitle}` : '',
      seoOgDescription: original.seoOgDescription || '',
      seoOgImage: original.seoOgImage || '',
      seoOgImageRatio: original.seoOgImageRatio || '1.91:1',
      seoOgImageFit: original.seoOgImageFit || 'cover',
      Price: Number(original.Price || 0),
      compareAtPrice: original.compareAtPrice != null ? Number(original.compareAtPrice) : null,
      discountPercentage: Number(original.discountPercentage || 0),
      discountType: original.discountType || 'none',
      discountEndsAt: original.discountEndsAt || null,
      isDiscounted: Boolean(original.isDiscounted),
      discountedPrice: original.discountedPrice != null ? Number(original.discountedPrice) : null,
      Images: copyRows(original.Images),
      Category: listOrEmpty(original.Category),
      vendors: copyRows(original.vendors),
      packOptions: copyRows(original.packOptions),
      variants: copyRows(original.variants),
      stockQuantity: Number(original.stockQuantity || 0),
      StockStatus: original.StockStatus || 'In Stock',
      showOnStore: false, // Clone starts as draft!
      isNewArrival: false,
      isBestSelling: false,
      isFeatured: false,
      isFreeDelivery: Boolean(original.isFreeDelivery),
      featuredPriority: 0,
      tags: listOrEmpty(original.tags),
      primaryTag: original.primaryTag || '',
    });

    // The copy is a hidden draft, so the store itself has nothing to refresh.
    updateTag(dashboardTags.all);

    return {
      success: true,
      message: `"${clonedProduct.Name}" duplicated successfully as a draft.`,
      product: toPlain({ ...clonedProduct.toObject(), _id: clonedProduct._id.toString() }),
    };
  } catch (error) {
    console.error('cloneProductAction error:', error);
    return fail(error.message);
  }
}

/** Writes SEO texts for the product form with AI. Nothing is saved. */
export async function generateProductSeoAction(payload) {
  try {
    const accessError = await getEditError();
    if (accessError) return fail(accessError);

    return await generateProductSeo(payload);
  } catch (error) {
    console.error('generateProductSeoAction error:', error);
    return fail('Failed to generate SEO content.');
  }
}

// ---------------------------------------------------------------------------
// Admin: several products
// ---------------------------------------------------------------------------

/** Publishes, hides, restocks or deletes the selected products. */
export async function bulkUpdateProductsAction({ action, productIds } = {}) {
  try {
    const accessError = await getAdminError('editProducts');
    if (accessError) return { success: false, error: accessError };

    if (!action || !['live', 'hidden', 'in-stock', 'out-of-stock', 'delete'].includes(action)) {
      return fail('Invalid action provided.');
    }

    // An empty filter would change, or delete, every product.
    const ids = toObjectIds(productIds);
    if (ids.length === 0) return fail('Please select at least one product.');
    const filter = { _id: { $in: ids } };

    await mongooseConnect();

    if (action === 'delete') {
      const result = await Product.deleteMany(filter);
      updateTag(productTags.all);
      updateTag(dashboardTags.all);
      return { success: true, message: `Successfully deleted ${result.deletedCount} product(s).` };
    }

    let update = {};
    if (action === 'live') update = { showOnStore: true };
    else if (action === 'hidden') update = { showOnStore: false };
    else if (action === 'in-stock') update = { StockStatus: 'In Stock' };
    else if (action === 'out-of-stock') update = { StockStatus: 'Out of Stock' };

    const result = await Product.updateMany(filter, { $set: update });

    updateTag(productTags.all);
    updateTag(dashboardTags.all);
    updateTag(homeTags.storefront);
    updateTag(homeTags.sections);

    return { success: true, message: `Successfully updated ${result.modifiedCount} product(s).` };
  } catch (error) {
    console.error('bulkUpdateProductsAction error:', error);
    return fail(error.message);
  }
}

/** Sets the same price, stock or discount on the selected products. Empty fields stay as they are. */
export async function bulkEditProductsAction(payload) {
  try {
    const accessError = await getAdminError('editProducts');
    if (accessError) return { success: false, error: accessError };

    const { productIds, price, compareAtPrice, stockQuantity, StockStatus, discountPercentage } = toPlain(payload);

    const ids = toObjectIds(productIds);
    if (ids.length === 0) {
      return fail('Please select at least one product.');
    }

    await mongooseConnect();

    const updateFields = {};
    const isGiven = (value) => value !== undefined && value !== null && value !== '';

    if (isGiven(price)) {
      const numPrice = Number(price);
      if (!isNaN(numPrice) && numPrice >= 0) {
        updateFields.Price = numPrice;
      }
    }

    if (isGiven(compareAtPrice)) {
      const numCompare = Number(compareAtPrice);
      if (!isNaN(numCompare) && numCompare >= 0) {
        updateFields.compareAtPrice = numCompare;
      }
    }

    if (isGiven(discountPercentage)) {
      const numDisc = Number(discountPercentage);
      if (!isNaN(numDisc) && numDisc >= 0 && numDisc <= 100) {
        updateFields.discountPercentage = numDisc;
        updateFields.isDiscounted = numDisc > 0;
      }
    }

    if (isGiven(stockQuantity)) {
      const numStock = Number(stockQuantity);
      if (!isNaN(numStock) && numStock >= 0) {
        updateFields.stockQuantity = numStock;
        // If status wasn't explicitly given, auto-derive
        if (!StockStatus) {
          updateFields.StockStatus = numStock > 0 ? 'In Stock' : 'Out of Stock';
        }
      }
    }

    if (StockStatus && ['In Stock', 'Out of Stock'].includes(StockStatus)) {
      updateFields.StockStatus = StockStatus;
    }

    if (Object.keys(updateFields).length === 0) {
      return fail('No valid price or stock fields provided to update.');
    }

    const result = await Product.updateMany({ _id: { $in: ids } }, { $set: updateFields });

    updateTag(productTags.all);
    updateTag(dashboardTags.all);
    updateTag(homeTags.storefront);
    updateTag(homeTags.sections);

    return {
      success: true,
      message: `Updated ${result.modifiedCount} product(s) successfully.`,
      modifiedCount: result.modifiedCount,
      updates: updateFields,
    };
  } catch (error) {
    console.error('bulkEditProductsAction error:', error);
    return fail(error.message);
  }
}

/** Saves which flash-sale products the home page shows, and their order. */
export async function updateLimitedOffersAction(productIds) {
  try {
    const accessError = await getAdminError('editProducts');
    if (accessError) return { success: false, error: accessError };

    const ids = Array.isArray(productIds)
      ? [...new Set(productIds.map((id) => String(id || '').trim()).filter((id) => mongoose.Types.ObjectId.isValid(id)))]
      : [];

    if (ids.length > LIMITED_OFFERS_MAX) {
      return fail('Limited Time Offers can include at most 10 products.');
    }

    await mongooseConnect();
    const products = ids.length
      ? await Product.find({ _id: { $in: ids } }).select('discountType discountEndsAt discountPercentage isDiscounted').lean()
      : [];
    const byId = new Map(products.map((product) => [String(product._id), product]));

    for (const id of ids) {
      const product = byId.get(id);
      if (!product || product.discountType !== 'time-based' || !isDiscountActive(product)) {
        return fail('Only products with an active flash sale can be added.');
      }
    }

    await Settings.updateOne(
      { singletonKey: SETTINGS_KEY },
      { $set: { limitedOfferProductIds: ids } },
      { upsert: true },
    );

    updateTag(settingsTags.all);
    updateTag(homeTags.storefront);
    revalidateTag(homeTags.page, 'max');
    revalidateTag(productTags.all, 'max');

    return { success: true, productIds: ids };
  } catch (error) {
    console.error('updateLimitedOffersAction error:', error);
    return fail('Could not save the list');
  }
}

export async function updateStockRequestStatus(requestId, newStatus) {
  try {
    const accessError = await getAdminError('editProducts');
    if (accessError) return fail(accessError);
    if (!['pending', 'contacted', 'closed'].includes(newStatus)) return fail('Invalid status');

    await mongooseConnect();
    const updated = await StockRequest.findByIdAndUpdate(
      String(requestId),
      { status: newStatus },
      { new: true }
    );

    if (!updated) {
      return fail('Request not found');
    }

    revalidatePath('/admin/restock-requests');
    return { success: true };
  } catch (error) {
    console.error('Failed to update stock request status:', error);
    return fail(error.message);
  }
}

// ---------------------------------------------------------------------------
// Storefront
// ---------------------------------------------------------------------------

/**
 * Fetch a subsequent chunk of products for infinite scroll.
 * Runs on server, benefits from Next.js 16 cache tags, returns plain serializable JSON.
 */
export async function fetchMoreProductsAction(filters) {
  try {
    // Generous: scrolling loads many pages, and shoppers on one mobile network can share an address.
    if (await isRateLimited('more_products', 240)) return fail(RATE_LIMIT_MESSAGE);

    const parsed = moreProductsSchema.safeParse(filters ?? {});
    if (!parsed.success) return fail('Failed to load products');

    const result = await getProductsList(parsed.data);

    return {
      success: true,
      items: result.items,
      total: result.total || 0,
      hasMore: Boolean(result.hasMore),
      page: result.page,
    };
  } catch (error) {
    console.error('fetchMoreProductsAction error:', error);
    return fail(error?.message || 'Failed to load products');
  }
}

/** Puts a shopper on the restock list of a product that is not available. Open to guests. */
export async function requestRestockAction(payload) {
  try {
    if (await isRateLimited('restock', 20)) return fail(RATE_LIMIT_MESSAGE);

    const parsed = restockRequestSchema.safeParse(payload);
    if (!parsed.success) return fail(parsed.error.issues[0].message);
    const { productId } = parsed.data;

    // Optional: get session user if logged in
    const session = await getServerSession(authOptions);
    const sessionName = session?.user?.name || '';

    const email = normalizeEmail(parsed.data.email) || normalizeEmail(session?.user?.email);
    const whatsappNumber = normalizePhone(parsed.data.whatsappNumber);

    if (!email && !whatsappNumber) return fail('Please provide a WhatsApp number or an email address.');
    if (email && !EMAIL_REGEX.test(email)) return fail('Please enter a valid email address.');
    if (whatsappNumber && whatsappNumber.length < 10) return fail('Please enter a valid WhatsApp number.');
    if (!mongoose.Types.ObjectId.isValid(productId)) return fail('Product not found.');

    await mongooseConnect();
    const product = await Product.findById(productId)
      .select('_id Name slug StockStatus showOnStore')
      .lean();
    if (!product) return fail('Product not found.');

    const isUnavailable = product.StockStatus === 'Out of Stock' || product.showOnStore === false;
    if (!isUnavailable) return fail('This product is already available.');

    const existingRequest = await StockRequest.findOne({
      productId: product._id,
      status: 'pending',
      $or: [email ? { email } : null, whatsappNumber ? { whatsappNumber } : null].filter(Boolean),
    }).lean();

    if (existingRequest) {
      return { success: true, message: 'You are already on the restock list for this product.' };
    }

    await StockRequest.create({
      productId: product._id,
      productSlug: product.slug || '',
      productName: product.Name,
      userName: sessionName,
      whatsappNumber,
      email,
    });

    return { success: true, message: 'We will let you know when this product is back in stock.' };
  } catch (error) {
    console.error('requestRestockAction error:', error);
    return { success: false, error: error.message };
  }
}

export async function addToWishlistAction(productId) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return { success: false, error: 'Unauthorized' };

    const safeProductId = String(productId || '').trim();
    if (!safeProductId) return { success: false, error: 'Product is required' };

    await mongooseConnect();
    const user = await User.findOneAndUpdate(
      { email: normalizeEmail(session.user.email) },
      { $addToSet: { wishlist: safeProductId } },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    ).select('wishlist').lean();

    return { success: true, data: await getWishlistPayload(user) };
  } catch (error) {
    console.error('addToWishlistAction error:', error);
    return { success: false, error: 'Wishlist request failed' };
  }
}

export async function removeFromWishlistAction(productId) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return { success: false, error: 'Unauthorized' };

    const safeProductId = String(productId || '').trim();
    if (!safeProductId) return { success: false, error: 'Product is required' };

    await mongooseConnect();
    const user = await User.findOneAndUpdate(
      { email: normalizeEmail(session.user.email) },
      { $pull: { wishlist: safeProductId } },
      { returnDocument: 'after' },
    ).select('wishlist').lean();

    return { success: true, data: await getWishlistPayload(user) };
  } catch (error) {
    console.error('removeFromWishlistAction error:', error);
    return { success: false, error: 'Wishlist request failed' };
  }
}

/** Adds the products a guest saved to the account they just signed in to. */
export async function mergeWishlistAction(productIds) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return { success: false, error: 'Unauthorized' };

    const safeIds = Array.isArray(productIds)
      ? productIds.map((id) => String(id || '').trim()).filter(Boolean)
      : [];
    const email = normalizeEmail(session.user.email);

    await mongooseConnect();
    const user = safeIds.length > 0
      ? await User.findOneAndUpdate(
        { email },
        { $addToSet: { wishlist: { $each: safeIds } } },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
      ).select('wishlist').lean()
      : await User.findOne({ email }).select('wishlist').lean();

    return { success: true, data: await getWishlistPayload(user) };
  } catch (error) {
    console.error('mergeWishlistAction error:', error);
    return { success: false, error: 'Wishlist request failed' };
  }
}
