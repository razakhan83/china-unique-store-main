import 'server-only';
import mongoose from 'mongoose';
import { cacheLife } from 'next/cache';
import { cacheTag } from 'next/cache';

import Category from '@/models/Category';
import CoverPhoto from '@/models/CoverPhoto';
import HomePage from '@/models/HomePage';
import Order from '@/models/Order';
import OrderLog from '@/models/OrderLog';
import Product from '@/models/Product';
import Settings from '@/models/Settings';
import User from '@/models/User';
import Review from '@/models/Review';
import { activeDiscountMongoFilter, isStorefrontDiscountVisible, limitedTimeOfferMongoFilter, resolveDiscountType } from '@/lib/discount';
import mongooseConnect from '@/lib/mongooseConnect';
import { optimizeCloudinaryUrl } from '@/lib/cloudinaryImage';
import {
  HOME_PAGE_SINGLETON_KEY,
  HOME_PAGE_PRODUCT_COLLECTIONS,
  normalizeHomePageSections,
} from '@/lib/homePageSections';
import { normalizeEmail } from '@/lib/admin';
import { normalizeVendorSnapshot } from '@/lib/vendors';
import { toCustomerOrderView } from '@/lib/customerOrderView';
import { getAccountOrderFilter } from '@/lib/orderOwnership';
import { resolvePaymentMethod } from '@/lib/payment';
import { getSiteUrl } from '@/lib/siteUrl';
import { SITE_NAME } from '@/lib/siteSeo';
import {
  DEFAULT_ORDER_STATUS,
  getOrderStatusQueryValue,
  getOrderStatusSummaryCounts,
  normalizeOrderStatus,
} from '@/lib/order-status';
import {
  getProductCategories,
  getProductCategoryNames,
  normalizeCategoryId,
} from '@/lib/productCategories';
import { normalizeProductImages } from '@/lib/productImages';
import { DEFAULT_CUSTOM_PAGES, getCustomPageBySlug as findCustomPageBySlug, mergeCustomPages } from '@/lib/customPages';

const SETTINGS_KEY = 'site-settings';
const COVER_PHOTOS_KEY = 'home-cover-photos';
const HOME_PAGE_PRODUCT_COLLECTION_CONFIG = {
  'featured': {
    label: 'Featured Products',
    viewAllHref: '/products?sort=featured',
  },
  'new-arrivals': {
    label: 'New Arrivals',
    viewAllHref: '/products?category=new-arrivals',
  },
  'best-sellers': {
    label: 'Best Sellers / Hot',
    viewAllHref: '/products?category=best-selling',
  },
  'special-offers': {
    label: 'Special Offers',
    viewAllHref: '/products?category=special-offers',
  },
  'top-rated': {
    label: 'Top Rated Products',
    viewAllHref: '',
  },
};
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
export const ORDER_SUMMARY_PROJECTION = [
  'orderId',
  'isDraft',
  'sourceTag',
  'customerName',
  'customerEmail',
  'customerPhone',
  'customerAddress',
  'customerCity',
  'landmark',
  'paymentMethod',
  'paymentStatus',
  'weight',
  'manualCodAmount',
  'itemType',
  'orderQuantity',
  'totalAmount',
  'shippingAmount',
  'discountAmount',
  'taxAmount',
  'taxRatePercent',
  'refundedAmount',
  'refunds',
  'status',
  'notes',
  'courierName',
  'trackingNumber',
  'nocAccountId',
  'nocLabelUrl',
  'courierBookingStatus',
  'nocStatus',
  'nocStatusTime',
  'nocParcelNo',
  'nocThirdPartyNo',
  'nocRemarks',
  'nocLastTrackedAt',
  'nocTrackingEvents',
  'courierBookingDate',
  'courierResponseDetails',
  'items',
  'createdAt',
  'updatedAt',
].join(' ');
let hasLoggedSettingsFetchFailure = false;
async function measureDataAccess(label, loader) {
  try {
    return await loader();
  } catch (error) {
    console.error(`[DATA] Failed ${label}:`, error.message);
    throw error;
  }
}

function cleanStoreCopy(value = '') {
  if (typeof value !== 'string') return value;
  return value
    .replace(/Must-Haves Gadgets/gi, 'Must-Have Gadgets')
    .replace(/Rechagable/gi, 'Rechargeable');
}

function normalizeAnnouncementMessages(messages = [], fallbackText = '') {
  const rawMessages = Array.isArray(messages) && messages.length > 0
    ? messages
    : String(fallbackText || '')
        .split(/\r?\n|[|•]+/)
        .map((text) => ({ text }))
        .filter((entry) => String(entry?.text || '').trim());

  return rawMessages
    .map((entry, index) => ({
      id: String(entry?.id || `announcement-${index + 1}`).trim(),
      text: String(entry?.text || '')
        .trim()
        .replace(/Rs\.?\s*2,?500/gi, 'Rs. 2,000')
        .replace(/\b2,?500\b/g, '2,000'),
      isActive: entry?.isActive !== false,
    }))
    .filter((entry) => entry.text);
}

function normalizeLogoUrl(value = '') {
  return optimizeCloudinaryUrl(String(value || '').trim(), {
    format: 'auto',
    quality: 'auto',
  });
}

function normalizeFaviconSize(value) {
  return Math.min(256, Math.max(32, Number(value) || 64));
}

function normalizeFaviconUrl(value = '', size = 64) {
  const normalizedSize = normalizeFaviconSize(size);
  return optimizeCloudinaryUrl(String(value || '').trim(), {
    width: normalizedSize,
    height: normalizedSize,
    crop: 'fill',
    gravity: 'auto',
    format: 'png',
    quality: 'auto',
  });
}

function escapeRegex(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeMediaItem(item, sortOrder = 0, fallbackItem = null) {
  if ((!item || typeof item !== 'object') && (!fallbackItem || typeof fallbackItem !== 'object')) return null;

  const source = item && typeof item === 'object' ? item : {};
  const fallback = fallbackItem && typeof fallbackItem === 'object' ? fallbackItem : {};
  const url = String(source.url || source.image || fallback.url || fallback.image || '').trim();
  if (!url || url.startsWith('data:') || url.length > 2048) return null;

  return {
    url: optimizeCloudinaryUrl(url),
    publicId: String(source.publicId || source.public_id || fallback.publicId || fallback.public_id || '').trim(),
    blurDataURL: (() => {
      const b = String(source.blurDataURL || fallback.blurDataURL || '').trim();
      return b.length > 1024 ? '' : b;
    })(),
    sortOrder: Number(source.sortOrder ?? sortOrder) || 0,
  };
}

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
function withoutAdminFields(value) {
  if (Array.isArray(value)) return value.map(withoutAdminFields);
  if (!value || Object.getPrototypeOf(value) !== Object.prototype) return value;

  const copy = {};
  for (const [key, entry] of Object.entries(value)) {
    if (!ADMIN_ONLY_KEYS.has(key)) copy[key] = withoutAdminFields(entry);
  }
  return copy;
}

function toImageUrls(images, limit = Infinity) {
  return Array.isArray(images) ? images.slice(0, limit).map((image) => ({ url: image.url })) : [];
}

/** What a product card shows and what the cart needs from it. Keep it small: lists send dozens. */
function toProductCardItem(product) {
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

function buildCustomerAggregationPipeline({ search = '', skip = 0, limit = 12 } = {}) {
  const safeSearch = String(search || '').trim();
  const searchRegex = safeSearch ? new RegExp(escapeRegex(safeSearch), 'i') : null;

  const matchConditions = {
    isDeleted: { $ne: true },
    isDraft: { $ne: true },
  };

  if (searchRegex) {
    matchConditions.$or = [
      { customerName: searchRegex },
      { customerEmail: searchRegex },
      { customerPhone: searchRegex },
      { customerCity: searchRegex },
      { customerAddress: searchRegex },
      { orderId: searchRegex },
    ];
  }

  const pipeline = [
    { $match: matchConditions },
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: {
          $cond: [
            { $ne: [{ $ifNull: ['$customerEmail', ''] }, ''] },
            { $ifNull: ['$customerEmail', ''] },
            {
              $cond: [
                { $ne: [{ $ifNull: ['$customerPhone', ''] }, ''] },
                { $ifNull: ['$customerPhone', ''] },
                { $toString: '$_id' },
              ],
            },
          ],
        },
        name: { $first: '$customerName' },
        email: { $first: { $ifNull: ['$customerEmail', ''] } },
        phone: { $first: '$customerPhone' },
        city: { $first: '$customerCity' },
        address: { $first: '$customerAddress' },
        landmark: { $first: '$landmark' },
        lastOrderAt: { $max: '$createdAt' },
        firstOrderAt: { $min: '$createdAt' },
        ordersCount: { $sum: 1 },
        totalSpent: { $sum: '$totalAmount' },
      },
    },
    { $sort: { lastOrderAt: -1 } },
    {
      $facet: {
        items: [
          { $skip: skip },
          { $limit: limit },
        ],
        totalCount: [{ $count: 'count' }],
        summary: [
          {
            $group: {
              _id: null,
              totalCustomers: { $sum: 1 },
              withEmail: {
                $sum: {
                  $cond: [{ $ne: ['$email', ''] }, 1, 0],
                },
              },
              withPhone: {
                $sum: {
                  $cond: [{ $ne: ['$phone', ''] }, 1, 0],
                },
              },
              withAddress: {
                $sum: {
                  $cond: [{ $ne: ['$address', ''] }, 1, 0],
                },
              },
            },
          },
        ],
      },
    },
  ];

  return pipeline;
}

function toOrderSummaryRow(order) {
  return {
    _id: order._id.toString(),
    orderId: order.orderId,
    isDraft: order.isDraft === true,
    sourceTag: order.sourceTag || '',
    customerName: order.customerName,
    customerEmail: order.customerEmail || '',
    customerPhone: order.customerPhone || '',
    customerAddress: order.customerAddress || '',
    customerCity: order.customerCity || '',
    landmark: order.landmark || '',
    paymentMethod: resolvePaymentMethod(order),
    paymentStatus: order.paymentStatus || 'COD',
    weight: Number(order.weight ?? 2),
    manualCodAmount: order.manualCodAmount,
    itemType: order.itemType || 'Mix',
    orderQuantity: Number(order.orderQuantity || 1),
    totalAmount: Number(order.totalAmount || 0),
    shippingAmount: order.shippingAmount != null ? Number(order.shippingAmount) : null,
    discountAmount: order.discountAmount != null ? Number(order.discountAmount) : 0,
    taxAmount: Number(order.taxAmount || 0),
    taxRatePercent: Number(order.taxRatePercent || 0),
    refundedAmount: Number(order.refundedAmount || 0),
    refunds: Array.isArray(order.refunds)
      ? order.refunds.map((r) => ({
          amount: Number(r.amount || 0),
          reason: r.reason || '',
          method: r.method || 'COD Adjustment',
          notes: r.notes || '',
          processedBy: r.processedBy || 'Staff',
          createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : null,
        }))
      : [],
    status: normalizeOrderStatus(order.status),
    notes: order.notes || '',
    courierName: order.courierName || '',
    trackingNumber: order.trackingNumber || '',
    nocAccountId: order.nocAccountId || 'portal_1',
    nocLabelUrl: order.nocLabelUrl || '',
    courierBookingStatus: order.courierBookingStatus || 'none',
    nocStatus: order.nocStatus || '',
    nocStatusTime: order.nocStatusTime || '',
    nocParcelNo: order.nocParcelNo || '',
    nocThirdPartyNo: order.nocThirdPartyNo || '',
    nocRemarks: order.nocRemarks || '',
    nocLastTrackedAt: order.nocLastTrackedAt ? new Date(order.nocLastTrackedAt).toISOString() : null,
    nocTrackingEvents: Array.isArray(order.nocTrackingEvents)
      ? order.nocTrackingEvents.map((e) => ({
          status: e.status || '',
          remarks: e.remarks || '',
          dateTime: e.dateTime || '',
          timestamp: e.timestamp || 0,
        }))
      : [],
    courierBookingDate: order.courierBookingDate ? new Date(order.courierBookingDate).toISOString() : null,
    courierResponseDetails: order.courierResponseDetails || null,
    items: Array.isArray(order.items)
      ? order.items.map((item) => ({
          ...item,
          _id: item._id?.toString(),
          productId: item.productId?.toString() || item.productId,
          sourcingVendors: Array.isArray(item.sourcingVendors)
            ? item.sourcingVendors
                .map((vendor) => normalizeVendorSnapshot(vendor))
                .filter(Boolean)
            : [],
        }))
      : [],
    createdAt: order.createdAt ? new Date(order.createdAt).toISOString() : null,
    updatedAt: order.updatedAt ? new Date(order.updatedAt).toISOString() : null,
  };
}

/** Every category with the fields a product shows. Small and cached, so products never need a second query for it. */
async function getCategoryIndex() {
  'use cache';
  cacheLife('foreverish');
  cacheTag('categories');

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
function findCategory(categories, value) {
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

/** Runs a product query and fills in the categories, in one trip to the database. */
async function loadProducts(query, categoriesPromise = getCategoryIndex()) {
  const [found, categories] = await Promise.all([query.lean(), categoriesPromise]);
  const byId = new Map(categories.map((category) => [category._id, category]));

  return [found].flat().filter(Boolean).map((product) =>
    serializeProduct({
      ...product,
      Category: [product.Category].flat().map((id) => byId.get(String(id))).filter(Boolean),
    }),
  );
}

const findProductCards = (filter) => Product.find({ showOnStore: true, ...filter }).select(PRODUCT_CARD_PROJECTION);

const LIVE_PRODUCTS_CAP = 250;

async function getLiveProductsRaw() {
  'use cache';
  cacheLife('foreverish');
  cacheTag('products', 'product-lists', 'categories');

  return measureDataAccess('getLiveProductsRaw', async () => {
    await mongooseConnect();
    return loadProducts(findProductCards({}).sort({ createdAt: -1 }).limit(LIVE_PRODUCTS_CAP));
  });
}

async function getSettingsRaw() {
  const defaultSettings = {
    _id: 'default',
    storeName: SITE_NAME,
    primaryColor: '#015347',
    accentColor: '#10b981',
    marqueeText: '',
    supportEmail: '',
    businessAddress: '',
    lightLogoUrl: '',
    darkLogoUrl: '',
    faviconUrl: '',
    faviconSizePx: 64,
    logoScalePercent: 100,
    emailLogoScalePercent: 100,
    invoiceLogoScalePercent: 100,
    whatsappNumber: '',
    facebookPageUrl: '',
    instagramUrl: '',
    trackingEnabled: false,
    facebookPixelId: '',
    tiktokPixelId: '',
    karachiDeliveryFee: 200,
    outsideKarachiDeliveryFee: 300,
    freeShippingThreshold: 5000,
    announcementBarEnabled: true,
    announcementBarText: '',
    announcementBarMessages: [],
    bankDepositEnabled: false,
    bankDepositAccountDetails: '',
    codEnabled: true,
    taxEnabled: false,
    taxRatePercent: 0,
    lowStockThreshold: 5,
    whatsappTemplates: {},
    emailTemplates: {},
    staffMembers: [],
    navigationMenuItems: [],
    urlRedirects: [],
    homepageSectionOrder: [],
    customPages: DEFAULT_CUSTOM_PAGES,
  };

  try {
    return await measureDataAccess('getSettingsRaw', async () => {
      await mongooseConnect();

      let settings = await Settings.findOne({ singletonKey: SETTINGS_KEY }).sort({ updatedAt: -1 }).lean();
      if (!settings) {
        settings = await Settings.create({ singletonKey: SETTINGS_KEY });
        settings = settings.toObject();
      }

      return {
        _id: settings._id.toString(),
        storeName: settings.storeName || SITE_NAME,
        primaryColor: settings.primaryColor || '#015347',
        accentColor: settings.accentColor || '#10b981',
        marqueeText: settings.marqueeText || '',
        supportEmail: settings.supportEmail || '',
        businessAddress: settings.businessAddress || '',
        lightLogoUrl: normalizeLogoUrl(settings.lightLogoUrl),
        darkLogoUrl: normalizeLogoUrl(settings.darkLogoUrl),
        faviconSizePx: normalizeFaviconSize(settings.faviconSizePx),
        faviconUrl: normalizeFaviconUrl(settings.faviconUrl, settings.faviconSizePx),
        logoScalePercent: Math.min(200, Math.max(60, Number(settings.logoScalePercent || 100))),
        emailLogoScalePercent: Math.min(200, Math.max(40, Number(settings.emailLogoScalePercent || 100))),
        invoiceLogoScalePercent: Math.min(200, Math.max(40, Number(settings.invoiceLogoScalePercent || 100))),
        whatsappNumber: settings.whatsappNumber || '',
        facebookPageUrl: settings.facebookPageUrl || '',
        instagramUrl: settings.instagramUrl || '',
        trackingEnabled: settings.trackingEnabled === true,
        facebookPixelId: settings.facebookPixelId || '',
        tiktokPixelId: settings.tiktokPixelId || '',
        karachiDeliveryFee: Number(settings.karachiDeliveryFee || 200),
        outsideKarachiDeliveryFee: Number(settings.outsideKarachiDeliveryFee || 300),
        freeShippingThreshold: Number(settings.freeShippingThreshold || 5000),
        announcementBarEnabled: settings.announcementBarEnabled ?? true,
        announcementBarText: settings.announcementBarText || '',
        announcementBarMessages: normalizeAnnouncementMessages(settings.announcementBarMessages, settings.announcementBarText),
        codEnabled: settings.codEnabled !== false,
        bankDepositEnabled: settings.bankDepositEnabled === true,
        bankDepositAccountDetails: settings.bankDepositAccountDetails || '',
        taxEnabled: settings.taxEnabled === true,
        taxRatePercent: Number(settings.taxRatePercent || 0),
        lowStockThreshold: Number(settings.lowStockThreshold ?? 5),
        whatsappTemplates: settings.whatsappTemplates || {},
        emailTemplates: settings.emailTemplates || {},
        staffMembers: Array.isArray(settings.staffMembers) ? settings.staffMembers : [],
        navigationMenuItems: Array.isArray(settings.navigationMenuItems) ? settings.navigationMenuItems : [],
        urlRedirects: Array.isArray(settings.urlRedirects) ? settings.urlRedirects : [],
        homepageSectionOrder: Array.isArray(settings.homepageSectionOrder) ? settings.homepageSectionOrder : [],
        customPages: mergeCustomPages(settings.customPages),
        guestModeEnabled: false,
        enableSecondaryNoc: settings.enableSecondaryNoc === true,
        limitedOfferProductIds: Array.isArray(settings.limitedOfferProductIds)
          ? settings.limitedOfferProductIds.map((id) => String(id)).filter(Boolean).slice(0, 10)
          : [],
      };
    });
  } catch (error) {
    if (process.env.NODE_ENV === 'production' && process.env.NEXT_PHASE === 'phase-production-build') {
      console.warn('[BUILD] MongoDB connection failed during build, returning default settings.');
    } else if (!hasLoggedSettingsFetchFailure) {
      console.error('[DB] Error fetching settings:', error.message);
      hasLoggedSettingsFetchFailure = true;
    }
    return defaultSettings;
  }
}

async function getCoverPhotosRaw() {
  await mongooseConnect();

  let coverPhoto = await CoverPhoto.findOne({ singletonKey: COVER_PHOTOS_KEY }).lean();
  if (!coverPhoto) {
    coverPhoto = await CoverPhoto.create({ singletonKey: COVER_PHOTOS_KEY });
    coverPhoto = coverPhoto.toObject();
  }

  return Array.isArray(coverPhoto.slides)
    ? coverPhoto.slides
        .map((item, index) => {
          const desktopImage = normalizeMediaItem(
            item.desktopImage || {
              url: item.url,
              publicId: item.publicId,
              blurDataURL: item.blurDataURL,
            },
            index,
          );
          if (!desktopImage) return null;
          const tabletImage = normalizeMediaItem(item.tabletImage, index, desktopImage);
          const mobileImage = normalizeMediaItem(item.mobileImage, index, desktopImage);

          return {
            desktopImage,
            tabletImage,
            mobileImage,
            alt: String(item.alt || '').trim(),
            sortOrder: Number(item.sortOrder ?? index) || 0,
          };
        })
        .filter(Boolean)
        .sort((a, b) => a.sortOrder - b.sortOrder)
    : [];
}

async function getCategoriesRaw() {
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

function buildDefaultHomePageSections({ categories = [], coverPhotos = [] } = {}) {
  const activeCategories = categories.filter(
    (category) => category.isEnabled !== false && category.id !== 'special-offers',
  );

  const sections = [];

  if (coverPhotos.length > 0) {
    sections.push({
      id: 'hero-slider-default',
      type: 'HeroSlider',
      order: sections.length,
      title: 'Hero Slider',
      slides: coverPhotos.map((slide, index) => ({
        desktopImage: slide.desktopImage,
        tabletImage: slide.tabletImage,
        mobileImage: slide.mobileImage || slide.tabletImage || slide.desktopImage,
        alt: slide.alt || `Store cover ${index + 1}`,
        sortOrder: index,
      })),
    });
  }

  sections.push({
    id: 'categories-grid-default',
    type: 'CategoriesGrid',
    order: sections.length,
    title: 'Shop by Category',
  });

  HOME_PAGE_PRODUCT_COLLECTIONS.forEach((collectionKey) => {
    sections.push({
      id: `collection-${collectionKey}`,
      type: 'ProductCollection',
      order: sections.length,
      title: HOME_PAGE_PRODUCT_COLLECTION_CONFIG[collectionKey]?.label || '',
      collectionKey,
      productLimit: 8,
    });
  });

  activeCategories.forEach((category) => {
    sections.push({
      id: `category-${category.id}`,
      type: 'ProductGridByCategory',
      order: sections.length,
      title: category.label,
      categoryId: category._id,
      productLimit: 8,
    });
  });

  return normalizeHomePageSections(sections);
}

async function getHomePageRaw() {
  await mongooseConnect();

  let homePage = await HomePage.findOne({ singletonKey: HOME_PAGE_SINGLETON_KEY }).lean();

  if (!homePage) {
    const [categories, coverPhotos] = await Promise.all([getCategoriesRaw(), getCoverPhotosRaw()]);
    homePage = await HomePage.create({
      singletonKey: HOME_PAGE_SINGLETON_KEY,
      sections: buildDefaultHomePageSections({ categories, coverPhotos }),
    });
    homePage = homePage.toObject();
  }

  return {
    _id: homePage._id.toString(),
    sections: normalizeHomePageSections(homePage.sections),
  };
}

async function getProductsForHomeCategorySectionsRaw(categoryIds = []) {
  const uniqueIds = Array.from(new Set((Array.isArray(categoryIds) ? categoryIds : []).filter(Boolean)));
  if (uniqueIds.length === 0) return [];

  await mongooseConnect();

  return loadProducts(findProductCards({ Category: { $in: uniqueIds } }).sort({ createdAt: -1 }));
}

/** One loader per product collection the home page can show. Each returns its products in display order. */
const HOME_COLLECTION_LOADERS = {
  featured: (limit) =>
    loadProducts(findProductCards({ isFeatured: true }).sort({ featuredPriority: -1, createdAt: -1 }).limit(limit)),

  // Products marked as new first, then the last 30 days. Shows the newest products if those are too few.
  async 'new-arrivals'(limit) {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const findNewest = (filter) =>
      loadProducts(findProductCards(filter).sort({ isNewArrival: -1, createdAt: -1 }).limit(limit));

    const products = await findNewest({ $or: [{ isNewArrival: true }, { createdAt: { $gte: thirtyDaysAgo } }] });
    return products.length < Math.min(4, limit) ? findNewest({}) : products;
  },

  // Products picked by the admin, then the most ordered ones, then the newest if there are still too few.
  async 'best-sellers'(limit) {
    const picked = await loadProducts(findProductCards({ isBestSelling: true }).sort({ createdAt: -1 }).limit(limit));
    const products = new Map(picked.map((product) => [product._id, product]));

    if (products.size < limit) {
      try {
        const topSold = await Order.aggregate([
          { $unwind: '$items' },
          { $group: { _id: '$items.productId', totalSold: { $sum: '$items.quantity' } } },
          { $sort: { totalSold: -1 } },
          { $limit: Math.max(limit * 3, 20) },
        ]);
        // Orders refer to a product by its id or, in older ones, by its slug.
        const keys = topSold.map((entry) => String(entry._id || '')).filter(Boolean);
        const isObjectId = (key) => /^[0-9a-fA-F]{24}$/.test(key);
        const sold = keys.length === 0 ? [] : await loadProducts(
          findProductCards({
            $or: [{ _id: { $in: keys.filter(isObjectId) } }, { slug: { $in: keys.filter((key) => !isObjectId(key)) } }],
          }),
        );
        const byKey = new Map(sold.flatMap((product) => [[product._id, product], [product.slug, product]]));

        for (const key of keys) {
          if (products.size >= limit) break;
          const product = byKey.get(key);
          if (product) products.set(product._id, product);
        }
      } catch (error) {
        console.error('[DATA] Error aggregating best sellers:', error.message);
      }
    }

    if (products.size < Math.min(4, limit)) {
      const newest = await loadProducts(
        findProductCards({ _id: { $nin: [...products.keys()] } })
          .sort({ isBestSelling: -1, createdAt: -1 })
          .limit(limit - products.size),
      );
      newest.forEach((product) => products.set(product._id, product));
    }

    return [...products.values()];
  },

  'special-offers': (limit) =>
    loadProducts(findProductCards(activeDiscountMongoFilter()).sort({ discountPercentage: -1, createdAt: -1 }).limit(limit)),

  async 'top-rated'(limit) {
    const Review = (await import('@/models/Review')).default;
    const summaries = await Review.aggregate([
      { $match: { isApproved: true } },
      { $group: { _id: '$productId', averageRating: { $avg: '$rating' }, reviewCount: { $sum: 1 } } },
      { $sort: { averageRating: -1, reviewCount: -1, _id: 1 } },
      { $limit: Math.max(limit * 4, 24) },
    ]);
    const ids = summaries.map((entry) => entry._id).filter(Boolean);
    if (ids.length === 0) return [];

    const byId = new Map((await loadProducts(findProductCards({ _id: { $in: ids } }))).map((product) => [product._id, product]));
    return summaries
      .filter((summary) => byId.has(String(summary._id)))
      .map(({ _id, averageRating, reviewCount }) => ({ ...byId.get(String(_id)), averageRating, reviewCount }));
  },
};

async function getProductsForHomeCollectionSectionsRaw(collectionKeys = [], limitByCollection = new Map()) {
  const keys = [...new Set(collectionKeys)].filter((key) => HOME_COLLECTION_LOADERS[key]);
  if (keys.length === 0) return new Map();

  await mongooseConnect();

  const entries = await Promise.all(
    keys.map(async (key) => {
      const limit = Math.min(24, Math.max(1, Number(limitByCollection.get(key) || 8)));
      const cards = (await HOME_COLLECTION_LOADERS[key](limit)).map(toProductCardItem);
      const visible = key === 'special-offers' ? cards.filter((card) => card.isDiscounted) : cards;
      return [key, visible.slice(0, limit)];
    }),
  );
  return new Map(entries);
}

export async function getStoreSettings() {
  'use cache';
  cacheLife('foreverish');
  cacheTag('settings');
  return getSettingsRaw();
}

export async function getStoreCustomPageBySlug(slug = '') {
  'use cache';
  cacheLife('foreverish');
  cacheTag('settings');

  const settings = await getSettingsRaw();
  return findCustomPageBySlug(settings.customPages, slug);
}

export async function getAdminCoverPhotos() {
  await mongooseConnect();

  let coverPhoto = await CoverPhoto.findOne({ singletonKey: COVER_PHOTOS_KEY }).lean();
  if (!coverPhoto) {
    coverPhoto = await CoverPhoto.create({ singletonKey: COVER_PHOTOS_KEY });
    coverPhoto = coverPhoto.toObject();
  }

  return Array.isArray(coverPhoto.slides)
    ? coverPhoto.slides
        .map((item, index) => {
          const desktopImage = normalizeMediaItem(
            item.desktopImage || {
              url: item.url,
              publicId: item.publicId,
              blurDataURL: item.blurDataURL,
            },
            index,
          );
          if (!desktopImage) return null;
          const tabletImage = normalizeMediaItem(item.tabletImage, index, desktopImage);
          const mobileImage = normalizeMediaItem(item.mobileImage, index, desktopImage);

          return {
            desktopImage,
            tabletImage,
            mobileImage,
            alt: String(item.alt || '').trim(),
            sortOrder: Number(item.sortOrder ?? index) || 0,
          };
        })
        .filter(Boolean)
        .sort((a, b) => a.sortOrder - b.sortOrder)
    : [];
}

export async function getStoreCategories() {
  'use cache';
  cacheLife('foreverish');
  cacheTag('categories');
  const categories = await getCategoriesRaw();
  return withoutAdminFields(
    categories.filter((category) => category.isEnabled !== false && category.id !== 'special-offers'),
  );
}

export async function getAdminHomePageBuilderData() {
  const [homePage, categories] = await Promise.all([getHomePageRaw(), getCategoriesRaw()]);

  return {
    sections: homePage.sections,
    categories: categories
      .filter((category) => category.isEnabled !== false && category.id !== 'special-offers')
      .map((category) => ({
        _id: category._id,
        id: category.id,
        label: category.label,
      })),
  };
}

export async function getAdminCategories() {
  await mongooseConnect();

  const [categories, counts] = await Promise.all([
    Category.find({
      slug: { $nin: ['special-offers', 'new-arrivals', 'featured', 'best-sellers'] },
    }).sort({ sortOrder: 1, name: 1 }).lean(),
    Product.aggregate([
      { $unwind: "$Category" },
      {
        $group: {
          _id: "$Category",
          productCount: { $sum: 1 },
        },
      },
    ]),
  ]);

  const productCountMap = new Map(counts.map((entry) => [String(entry._id), Number(entry.productCount || 0)]));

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


async function getLimitedOfferCards() {
  const settings = await getSettingsRaw();
  const ids = Array.isArray(settings.limitedOfferProductIds)
    ? settings.limitedOfferProductIds.map((id) => String(id)).filter(Boolean).slice(0, 10)
    : [];
  const objectIds = ids.filter((id) => mongoose.Types.ObjectId.isValid(id));
  if (objectIds.length === 0) return [];

  await mongooseConnect();
  const products = await loadProducts(
    findProductCards({ _id: { $in: objectIds }, discountType: 'time-based', discountEndsAt: { $ne: null } }),
  );

  const byId = new Map(products.map((product) => [product._id, product]));

  return ids
    .map((id) => byId.get(String(id)))
    .filter(Boolean)
    .map(toProductCardItem)
    .filter((product) => product.isDiscounted);
}

export async function getStorefrontHomePage() {
  'use cache';
  cacheLife('foreverish');
  cacheTag('home-page-v3', 'categories', 'products', 'product-lists');

  try {
    const [homePage, categories] = await Promise.all([getHomePageRaw(), getCategoriesRaw()]);
    const activeCategories = categories.filter(
      (category) => category.isEnabled !== false && category.id !== 'special-offers',
    );
    const categoryMap = new Map(categories.map((category) => [category._id, category]));
    const categorySectionIds = homePage.sections
      .filter((section) => section.isEnabled !== false && section.type === 'ProductGridByCategory')
      .map((section) => section.categoryId)
      .filter(Boolean);
    const collectionSections = homePage.sections.filter(
      (section) => section.isEnabled !== false && section.type === 'ProductCollection',
    );
    const collectionLimitMap = new Map();
    collectionSections.forEach((section) => {
      const currentLimit = Number(collectionLimitMap.get(section.collectionKey) || 0);
      collectionLimitMap.set(
        section.collectionKey,
        Math.max(currentLimit, Number(section.productLimit || 8)),
      );
    });
    const findSection = (type) => homePage.sections.find((section) => section.isEnabled !== false && section.type === type);
    const reviewSection = findSection('CustomerReviews');
    const [categoryProducts, collectionProductsMap, limitedOfferProducts, testimonials] = await Promise.all([
      getProductsForHomeCategorySectionsRaw(categorySectionIds),
      getProductsForHomeCollectionSectionsRaw(
        collectionSections.map((section) => section.collectionKey),
        collectionLimitMap,
      ),
      findSection('LimitedTimeOffers') ? getLimitedOfferCards() : [],
      reviewSection ? getStorefrontTestimonials(reviewSection.reviewLimit || 10).catch(() => []) : [],
    ]);
    const productsByCategoryId = new Map();

    for (const product of categoryProducts) {
      const cardItem = toProductCardItem(product);

      for (const category of getProductCategories(product)) {
        const categoryId = String(category._id || '');
        if (!categoryId || !categorySectionIds.includes(categoryId)) continue;

        if (!productsByCategoryId.has(categoryId)) {
          productsByCategoryId.set(categoryId, []);
        }

        const items = productsByCategoryId.get(categoryId);
        if (!items.some((item) => item._id === cardItem._id)) {
          items.push(cardItem);
        }
      }
    }

    const sections = homePage.sections
      .filter((section) => section.isEnabled !== false)
      .map((section) => {
        if (section.type === 'HeroSlider') {
          const slides = Array.isArray(section.slides)
            ? section.slides.filter((slide) =>
                Boolean(
                  slide?.desktopImage?.url ||
                  slide?.mobileImage?.url ||
                  slide?.pcSrc ||
                  slide?.mobileSrc ||
                  slide?.image ||
                  slide?.src
                )
              )
            : [];

          return slides.length > 0 ? { ...section, slides } : null;
        }

        if (section.type === 'CategoriesGrid') {
          return activeCategories.length > 0 ? { ...section, categories: activeCategories } : null;
        }

        if (section.type === 'ProductBanner') {
          const desktopImages = Array.isArray(section.desktopImages)
            ? section.desktopImages.filter((item) => item?.image?.url).slice(0, 2)
            : [];
          const mobileImage = section.mobileImage?.image?.url ? section.mobileImage : null;

          return desktopImages.length === 2 && mobileImage
            ? {
                ...section,
                desktopImages,
                mobileImage,
              }
            : null;
        }

        if (section.type === 'ScrollableBannerCarousel') {
          const carouselBanners = Array.isArray(section.carouselBanners)
            ? section.carouselBanners.filter((item) => item?.image?.url)
            : [];

          return carouselBanners.length > 0
            ? {
                ...section,
                carouselBanners,
              }
            : null;
        }

        if (section.type === 'ProductGridByCategory') {
          const category = categoryMap.get(section.categoryId);
          if (!category || category.isEnabled === false) return null;

          const limit = Math.min(24, Math.max(1, Number(section.productLimit || category.storefrontProductLimit || 8)));
          const allCategoryItems = productsByCategoryId.get(section.categoryId) || [];
          const itemMap = new Map(allCategoryItems.map((item) => [String(item._id), item]));
          const pinnedIds = Array.isArray(category.featuredProductIds) ? category.featuredProductIds : [];
          const mode = category.showcaseSelectionMode || 'pinned_first';

          let resolvedProducts = [];

          if (mode === 'curated_only') {
            for (const pid of pinnedIds) {
              const matched = itemMap.get(String(pid));
              if (matched && !resolvedProducts.some((p) => p._id === matched._id)) {
                resolvedProducts.push(matched);
                if (resolvedProducts.length >= limit) break;
              }
            }
          } else if (mode === 'latest') {
            resolvedProducts = allCategoryItems.slice(0, limit);
          } else {
            // 'pinned_first'
            for (const pid of pinnedIds) {
              const matched = itemMap.get(String(pid));
              if (matched && !resolvedProducts.some((p) => p._id === matched._id)) {
                resolvedProducts.push(matched);
                if (resolvedProducts.length >= limit) break;
              }
            }
            if (resolvedProducts.length < limit) {
              for (const item of allCategoryItems) {
                if (!resolvedProducts.some((p) => p._id === item._id)) {
                  resolvedProducts.push(item);
                  if (resolvedProducts.length >= limit) break;
                }
              }
            }
          }

          if (resolvedProducts.length === 0) return null;

          return {
            ...section,
            category,
            products: resolvedProducts,
          };
        }

        if (section.type === 'LimitedTimeOffers') {
          const products = limitedOfferProducts.slice(0, 10);
          if (products.length === 0) return null;

          return {
            ...section,
            title: section.title || 'Limited Time Offers',
            description: section.description || '',
            products,
            viewAllHref: '/products?category=special-offers',
          };
        }

        if (section.type === 'ProductCollection') {
          const collectionKey = HOME_PAGE_PRODUCT_COLLECTIONS.includes(section.collectionKey)
            ? section.collectionKey
            : 'new-arrivals';
          const config = HOME_PAGE_PRODUCT_COLLECTION_CONFIG[collectionKey];
          const products = (collectionProductsMap.get(collectionKey) || []).slice(0, section.productLimit || 8);

          if (!config || products.length === 0) return null;

          return {
            ...section,
            collectionKey,
            title: section.title || config.label,
            viewAllHref: config.viewAllHref || '',
            products,
          };
        }

        if (section.type === 'VideoCatalog') {
          const pcVideo = section.pcVideo?.url ? section.pcVideo : null;
          const mobileVideo = section.mobileVideo?.url ? section.mobileVideo : null;

          return pcVideo || mobileVideo
            ? {
                ...section,
                pcVideo,
                mobileVideo,
              }
            : null;
        }

        if (section.type === 'CustomerReviews') {
          return {
            ...section,
          };
        }

        return null;
      })
      .filter(Boolean);

    const finalSections = sections
      .map((section) => {
        if (section.type === 'CustomerReviews') {
          if (testimonials.length === 0) return null;
          return {
            ...section,
            reviews: testimonials,
          };
        }
        return section;
      })
      .filter(Boolean);

    return { sections: withoutAdminFields(finalSections) };
  } catch (error) {
    if (process.env.NODE_ENV === 'production' && process.env.NEXT_PHASE === 'phase-production-build') {
      console.warn('[BUILD] MongoDB connection failed while building homepage, returning empty sections.');
      return { sections: [] };
    }

    throw error;
  }
}

export async function getProductsList({ category = 'all', search = '', sort = 'newest', page = 1, limit = 12, price = 'all', inStockOnly = false } = {}) {
  'use cache';
  if (search && String(search).trim()) {
    cacheLife('minutes');
  } else {
    cacheLife('foreverish');
  }
  cacheTag('products', 'product-lists', 'categories');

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
  cacheTag('products', 'product-lists', 'categories');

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

export async function getStorefrontTestimonials(limit = 10) {
  'use cache';
  cacheLife('foreverish');
  cacheTag('all-reviews', 'storefront-testimonials', 'home-page');

  await mongooseConnect();
  const Review = (await import('@/models/Review')).default;
  const safeLimit = Math.min(10, Math.max(1, Number(limit) || 10));

  const reviews = await Review.find({
    showOnHome: true,
    $or: [{ status: 'Approved' }, { isApproved: true }],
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
  cacheTag(`reviews-${productId}`, 'all-reviews');

  const safeProductId = String(productId || '').trim();
  if (!safeProductId) return [];

  await mongooseConnect();
  const Review = (await import('@/models/Review')).default;

  // Cast to ObjectId when valid so Mongoose can use the indexed ObjectId field correctly
  const queryId = mongoose.Types.ObjectId.isValid(safeProductId)
    ? new mongoose.Types.ObjectId(safeProductId)
    : safeProductId;

  const reviews = await Review.find({ productId: queryId, isApproved: true })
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

export async function getProductReviewSummary(productId) {
  'use cache';
  cacheLife('foreverish');
  cacheTag(`reviews-${productId}`);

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
      { $match: { productId: queryId, isApproved: true } },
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

  cacheTag('products', `product-${safeSlug}`, `product-${decodedSlug}`, `product-${hyphenated}`);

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

/** The address part of every product customers can open, for the quick check in proxy.js. */
export async function getStoreProductSlugs() {
  'use cache';
  cacheTag('products', 'product-lists');

  try {
    await mongooseConnect();
    const products = await Product.find({ showOnStore: { $ne: false } }).select('slug').lean();
    cacheLife('foreverish');
    return products.map((product) => product.slug).filter(Boolean);
  } catch (error) {
    console.error('[DATA] getStoreProductSlugs failed:', error.message);
    cacheLife('minutes'); // Try the database again soon.
    return [];
  }
}

export async function getProductPrerenderParams(limit = 1) {
  'use cache';
  cacheLife('foreverish');
  cacheTag('products');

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
  cacheTag('products', 'categories');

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
  cacheTag('products', 'product-lists', 'settings', 'categories', 'feeds');

  try {
    return await measureDataAccess('getCatalogFeed', async () => {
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
  } catch (error) {
    if (process.env.NODE_ENV === 'production' && process.env.NEXT_PHASE === 'phase-production-build') {
      console.warn('[BUILD] MongoDB connection failed while building catalog feed, returning an empty feed.');
      return {
        generatedAt: new Date().toISOString(),
        storeName: SITE_NAME,
        currency: 'PKR',
        items: [],
      };
    }

    throw error;
  }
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

export async function getAdminOrdersPage({
  search = '',
  status = DEFAULT_ORDER_STATUS,
  paymentFilter = 'all',
  startDate = '',
  endDate = '',
  page = 1,
  limit = 12,
} = {}) {
  await mongooseConnect();

  const safeSearch = String(search || '').trim();
  const safeStatus = normalizeOrderStatus(status || DEFAULT_ORDER_STATUS);
  const safePaymentFilter = String(paymentFilter || 'all').trim().toLowerCase();
  const safeStartDate = String(startDate || '').trim();
  const safeEndDate = String(endDate || '').trim();
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(200, Math.max(1, Number(limit) || 12));

  const query = { isDeleted: { $ne: true } };

  if (safeStatus === 'draft') {
    query.isDraft = true;
  } else if (safeStatus !== 'all') {
    query.isDraft = { $ne: true };
    query.status = getOrderStatusQueryValue(safeStatus);
  }

  // Works on any tab: orders whose bank deposit still has to be checked.
  if (safePaymentFilter === 'bank-pending') {
    query.paymentStatus = 'Pending Bank Verification';
    query.isDraft = { $ne: true };
  }

  if (safeStatus === 'Delivered') {
    if (safePaymentFilter === 'paid') {
      query.paymentStatus = 'Paid';
    } else if (safePaymentFilter === 'pending') {
      query.paymentStatus = { $ne: 'Paid' };
    }
  }

  if (safeSearch) {
    const searchRegex = new RegExp(escapeRegex(safeSearch), 'i');
    query.$or = [
      { orderId: searchRegex },
      { customerName: searchRegex },
      { customerPhone: searchRegex },
    ];
  }

  if (safeStartDate || safeEndDate) {
    query.createdAt = {};
    if (safeStartDate) {
      const start = new Date(safeStartDate);
      start.setHours(0, 0, 0, 0);
      query.createdAt.$gte = start;
    }
    if (safeEndDate) {
      const end = new Date(safeEndDate);
      end.setHours(23, 59, 59, 999);
      query.createdAt.$lte = end;
    }
  }

  const skip = (safePage - 1) * safeLimit;

  const [items, total, statusCounts, draftCount, trashCount, deliveredPaidCount] = await Promise.all([
    Order.find(query)
      .select(ORDER_SUMMARY_PROJECTION)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .lean()
      .then((orders) => orders.map(toOrderSummaryRow)),
    Order.countDocuments(query),
    Order.aggregate([
      {
        $match: {
          isDraft: { $ne: true },
          isDeleted: { $ne: true },
        },
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]),
    Order.countDocuments({ isDraft: true, isDeleted: { $ne: true } }),
    Order.countDocuments({ isDeleted: true }),
    Order.countDocuments({ isDraft: { $ne: true }, isDeleted: { $ne: true }, status: 'Delivered', paymentStatus: 'Paid' }),
  ]);

  const statusCountMap = new Map(
    (Array.isArray(statusCounts) ? statusCounts : []).map((entry) => [String(entry?._id || ''), Number(entry?.count || 0)])
  );
  const summaryCounts = getOrderStatusSummaryCounts(statusCountMap);
  const deliveredTotal = summaryCounts.deliveredCount || 0;
  const deliveredPendingCount = Math.max(0, deliveredTotal - deliveredPaidCount);

  return {
    items,
    total,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.ceil(total / safeLimit),
    hasMore: skip + safeLimit < total,
    searchTerm: safeSearch,
    status: safeStatus,
    paymentFilter: safePaymentFilter,
    startDate: safeStartDate,
    endDate: safeEndDate,
    summary: {
      ...summaryCounts,
      draftCount,
      trashCount,
      deliveredPaidCount,
      deliveredPendingCount,
      allCount: summaryCounts.allCount + draftCount,
    },
  };
}

export async function getAdminTrashOrders() {
  await mongooseConnect();

  const items = await Order.find({ isDeleted: true })
    .sort({ deletedAt: -1 })
    .select('orderId customerName customerPhone totalAmount isDraft deletedAt createdAt')
    .limit(500)
    .lean();

  return items.map((o) => ({
    _id: String(o._id),
    orderId: o.orderId || '',
    customerName: o.customerName || '',
    customerPhone: o.customerPhone || '',
    totalAmount: Number(o.totalAmount || 0),
    isDraft: o.isDraft === true,
    deletedAt: o.deletedAt ? o.deletedAt.toISOString() : null,
    createdAt: o.createdAt ? o.createdAt.toISOString() : null,
  }));
}

export async function getAdminUsersPage({
  search = '',
  status = 'all',
  type = 'registered',
  page = 1,
  limit = 12,
} = {}) {
  await mongooseConnect();

  const safeSearch = String(search || '').trim();
  const safeStatus = String(status || 'all').trim() || 'all';
  const safeType = String(type || 'registered').trim() || 'registered';
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.max(1, Number(limit) || 12);
  const skip = (safePage - 1) * safeLimit;

  if (safeType === 'customers') {
    const [result] = await Order.aggregate(
      buildCustomerAggregationPipeline({
        search: safeSearch,
        skip,
        limit: safeLimit,
      }),
    );

    const items = Array.isArray(result?.items) ? result.items : [];
    const total = Number(result?.totalCount?.[0]?.count || 0);
    const summary = result?.summary?.[0] || {};

    return {
      items: items.map((customer) => ({
        ...customer,
        _id: String(customer._id || ''),
        email: customer.email || '',
        phone: customer.phone || '',
        city: customer.city || '',
        address: customer.address || '',
        landmark: customer.landmark || '',
        ordersCount: Number(customer.ordersCount || 0),
        totalSpent: Number(customer.totalSpent || 0),
        createdAt: customer.firstOrderAt?.toISOString?.() || null,
        updatedAt: customer.lastOrderAt?.toISOString?.() || null,
        customerType: 'customer',
      })),
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
      hasMore: skip + safeLimit < total,
      searchTerm: safeSearch,
      status: 'all',
      type: safeType,
      summary: {
        totalUsers: Number(summary.totalCustomers || 0),
        activeUsers: Number(summary.withPhone || 0),
        disabledUsers: Math.max(0, Number(summary.totalCustomers || 0) - Number(summary.withPhone || 0)),
        withEmail: Number(summary.withEmail || 0),
        withAddress: Number(summary.withAddress || 0),
      },
    };
  }

  const query = {};

  if (safeStatus === 'active') query.disabled = { $ne: true };
  if (safeStatus === 'disabled') query.disabled = true;

  if (safeSearch) {
    const searchRegex = new RegExp(escapeRegex(safeSearch), 'i');
    query.$or = [{ name: searchRegex }, { email: searchRegex }];
  }

  const [items, total, totalUsers, disabledUsers] = await Promise.all([
    User.find(query).sort({ createdAt: -1 }).skip(skip).limit(safeLimit).lean(),
    User.countDocuments(query),
    User.countDocuments(),
    User.countDocuments({ disabled: true }),
  ]);

  const emails = items.map((u) => u.email).filter(Boolean);
  const phones = items.map((u) => u.phone).filter(Boolean);
  const userIds = items.map((u) => u._id.toString());

  const orderStats = (emails.length > 0 || phones.length > 0 || userIds.length > 0)
    ? await Order.aggregate([
        {
          $match: {
            isDeleted: { $ne: true },
            isDraft: { $ne: true },
            $or: [
              ...(emails.length > 0 ? [{ customerEmail: { $in: emails } }] : []),
              ...(phones.length > 0 ? [{ customerPhone: { $in: phones } }] : []),
              { userId: { $in: userIds } },
            ],
          },
        },
        {
          $group: {
            _id: {
              $cond: [
                { $ne: [{ $ifNull: ['$customerEmail', ''] }, ''] },
                '$customerEmail',
                { $ifNull: ['$customerPhone', { $toString: '$userId' }] },
              ],
            },
            ordersCount: { $sum: 1 },
            totalSpent: { $sum: '$totalAmount' },
          },
        },
      ])
    : [];

  const statsMap = new Map();
  orderStats.forEach((s) => {
    if (s._id) statsMap.set(String(s._id).toLowerCase(), s);
  });

  return {
    items: items.map((user) => {
      const emailKey = user.email ? String(user.email).toLowerCase() : '';
      const phoneKey = user.phone ? String(user.phone).toLowerCase() : '';
      const stat = statsMap.get(emailKey) || statsMap.get(phoneKey) || statsMap.get(user._id.toString());
      return {
        ...user,
        _id: user._id.toString(),
        ordersCount: Number(stat?.ordersCount || 0),
        totalSpent: Number(stat?.totalSpent || 0),
        createdAt: user.createdAt?.toISOString(),
        updatedAt: user.updatedAt?.toISOString(),
      };
    }),
    total,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.ceil(total / safeLimit),
    hasMore: skip + safeLimit < total,
    searchTerm: safeSearch,
    status: safeStatus,
    type: safeType,
    summary: {
      totalUsers,
      disabledUsers,
      activeUsers: Math.max(0, totalUsers - disabledUsers),
    },
  };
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

export async function getUserOrders(email) {
  if (!email) return [];
  await mongooseConnect();
  
  const normalizedEmail = normalizeEmail(email);

  // A phone number or a typed email is not proof of ownership, so guest orders are never
  // listed here until they are claimed. The rules live in lib/orderOwnership.js.
  const orders = await Order.find({ isDraft: { $ne: true }, ...getAccountOrderFilter(normalizedEmail) })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  return orders.map(toCustomerOrderView);
}

export async function getOrderById(id) {
  await mongooseConnect();
  const order = await Order.findById(String(id || '')).lean();
  if (!order) return null;

  const productIdentifiers = Array.from(
    new Set(
      (Array.isArray(order.items) ? order.items : [])
        // Lines that saved their vendors at checkout do not need the product.
        .filter((item) => !item?.sourcingVendors?.some(normalizeVendorSnapshot))
        .map((item) => String(item?.productId || '').trim())
        .filter(Boolean)
    )
  );

  let productLookup = new Map();
  if (productIdentifiers.length > 0) {
    const objectIds = productIdentifiers.filter((value) => mongoose.Types.ObjectId.isValid(value));
    const products = await Product.find({
      $or: [
        { slug: { $in: productIdentifiers } },
        ...(objectIds.length > 0 ? [{ _id: { $in: objectIds } }] : []),
      ],
    })
      .select('slug vendors')
      .lean();

    productLookup = new Map();
    products.forEach((product) => {
      const normalizedVendors = Array.isArray(product.vendors)
        ? product.vendors.map(normalizeVendorSnapshot).filter(Boolean)
        : [];

      productLookup.set(product._id.toString(), normalizedVendors);
      if (product.slug) {
        productLookup.set(String(product.slug), normalizedVendors);
      }
    });
  }

  const normalizedOrder = toOrderSummaryRow(order);
  normalizedOrder.items = normalizedOrder.items.map((item) => ({
    ...item,
    sourcingVendors:
      Array.isArray(item.sourcingVendors) && item.sourcingVendors.length > 0
        ? item.sourcingVendors
        : productLookup.get(String(item.productId || '').trim()) || [],
  }));

  return normalizedOrder;
}

export async function getOrderLogs(orderId) {
  await mongooseConnect();
  const normalizedOrderId = mongoose.Types.ObjectId.isValid(String(orderId || ''))
    ? new mongoose.Types.ObjectId(String(orderId))
    : String(orderId || '');

  const logs = await OrderLog.find({ orderId: normalizedOrderId })
    .sort({ createdAt: -1 })
    .lean();
  
  return logs.map(log => ({
    ...log,
    _id: log._id.toString(),
    orderId: log.orderId.toString(),
    createdAt: log.createdAt.toISOString(),
  }));
}

export async function getCustomerOtherOrders(phone, currentOrderId) {
  if (!phone || String(phone).trim().length < 6) return [];
  await mongooseConnect();

  const rawPhone = String(phone).trim();
  const digits = rawPhone.replace(/\D/g, '').slice(-9);
  if (!digits) return [];

  const query = {
    isDeleted: { $ne: true },
    customerPhone: { $regex: digits, $options: 'i' },
  };

  if (currentOrderId && mongoose.Types.ObjectId.isValid(String(currentOrderId))) {
    query._id = { $ne: new mongoose.Types.ObjectId(String(currentOrderId)) };
  }

  const orders = await Order.find(query).sort({ createdAt: -1 }).limit(10).lean();
  return orders.map(toOrderSummaryRow);
}

export async function getCustomerDetail(idOrPhoneOrEmail) {
  await mongooseConnect();
  const rawId = decodeURIComponent(String(idOrPhoneOrEmail || '').trim());
  if (!rawId) return null;

  const matchConditions = [
    { customerEmail: rawId },
    { customerPhone: rawId },
  ];

  let userRecord = null;
  if (mongoose.Types.ObjectId.isValid(rawId)) {
    matchConditions.push({ userId: new mongoose.Types.ObjectId(rawId) });
    matchConditions.push({ _id: new mongoose.Types.ObjectId(rawId) });
    userRecord = await User.findById(rawId).lean();
    if (userRecord) {
      if (userRecord.email) matchConditions.push({ customerEmail: userRecord.email });
      if (userRecord.phone) matchConditions.push({ customerPhone: userRecord.phone });
    }
  }

  const orders = await Order.find({
    isDeleted: { $ne: true },
    $or: matchConditions,
  }).sort({ createdAt: -1 }).lean();

  if (orders.length === 0 && !userRecord) {
    return null;
  }

  const firstOrder = orders[orders.length - 1];
  const lastOrder = orders[0];
  const totalSpent = orders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
  const totalOrders = orders.length;
  const avgOrderValue = totalOrders > 0 ? Math.round(totalSpent / totalOrders) : 0;

  const customerName = userRecord?.name || lastOrder?.customerName || 'Customer';
  const customerEmail = userRecord?.email || lastOrder?.customerEmail || '';
  const customerPhone = userRecord?.phone || lastOrder?.customerPhone || '';
  const customerAddress = lastOrder?.customerAddress || '';
  const customerCity = lastOrder?.customerCity || '';

  return {
    id: rawId,
    name: customerName,
    email: customerEmail,
    phone: customerPhone,
    address: customerAddress,
    city: customerCity,
    isRegisteredUser: Boolean(userRecord),
    registeredAt: userRecord?.createdAt ? new Date(userRecord.createdAt).toISOString() : null,
    totalSpent,
    totalOrders,
    avgOrderValue,
    firstOrderDate: firstOrder?.createdAt ? new Date(firstOrder.createdAt).toISOString() : null,
    lastOrderDate: lastOrder?.createdAt ? new Date(lastOrder.createdAt).toISOString() : null,
    orders: orders.map(toOrderSummaryRow),
  };
}

export async function getAdminDashboardData() {
  'use cache';
  cacheLife('adminDashboard');
  cacheTag('admin-dashboard');

  await mongooseConnect();

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startOfTomorrow = new Date(startOfToday);
  startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);

  const loadLowStock = async () => {
    const threshold = Number((await getSettingsRaw())?.lowStockThreshold ?? 5);
    const products = await Product.find({ stockQuantity: { $lte: threshold }, showOnStore: true })
      .select('Name stockQuantity StockStatus Images Price slug')
      .sort({ stockQuantity: 1 })
      .limit(8)
      .lean();
    return { threshold, products };
  };

  const [orderDashboardAgg, productDashboardAgg, recentReviewsAgg, lowStock] = await Promise.all([
    Order.aggregate([
      {
        $facet: {
          draftCount: [
            { $match: { isDraft: true, isDeleted: { $ne: true } } },
            { $count: 'count' },
          ],
          confirmedCount: [
            { $match: { isDraft: { $ne: true }, isDeleted: { $ne: true }, status: { $in: ['Order Confirmed', 'Confirmed', 'Pending'] } } },
            { $count: 'count' },
          ],
          shippedCount: [
            { $match: { isDraft: { $ne: true }, isDeleted: { $ne: true }, status: 'Shipped' } },
            { $count: 'count' },
          ],
          outForDeliveryCount: [
            { $match: { isDraft: { $ne: true }, isDeleted: { $ne: true }, status: { $in: ['Out For Delivery', 'Out for Delivery'] } } },
            { $count: 'count' },
          ],
          totals: [
            {
              $match: {
                isDraft: { $ne: true },
                isDeleted: { $ne: true },
              },
            },
            {
              $group: {
                _id: null,
                totalOrders: { $sum: 1 },
                pendingOrders: {
                  $sum: {
                    $cond: [{ $in: ['$status', ['Order Confirmed', 'Confirmed', 'Pending']] }, 1, 0],
                  },
                },
                totalRevenue: { $sum: '$totalAmount' },
              },
            },
          ],
          customers: [
            {
              $match: {
                isDraft: { $ne: true },
                isDeleted: { $ne: true },
              },
            },
            {
              $group: {
                _id: {
                  $cond: [
                    { $ne: [{ $ifNull: ['$customerEmail', ''] }, ''] },
                    { $ifNull: ['$customerEmail', ''] },
                    {
                      $cond: [
                        { $ne: [{ $ifNull: ['$customerPhone', ''] }, ''] },
                        { $ifNull: ['$customerPhone', ''] },
                        { $toString: '$_id' },
                      ],
                    },
                  ],
                },
              },
            },
            { $count: 'count' },
          ],
          recentOrders: [
            {
              $match: {
                isDraft: { $ne: true },
                isDeleted: { $ne: true },
              },
            },
            { $sort: { createdAt: -1 } },
            { $limit: 5 },
          ],
          dailyConfirmedOrders: [
            {
              $match: {
                isDraft: { $ne: true },
                isDeleted: { $ne: true },
                status: { $in: ['Order Confirmed', 'Confirmed', 'Pending'] },
                createdAt: { $gte: startOfToday, $lt: startOfTomorrow },
              },
            },
            { $count: 'count' },
          ],
          topProducts: [
            {
              $match: {
                isDraft: { $ne: true },
                isDeleted: { $ne: true },
              },
            },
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
              },
            },
            { $sort: { totalSold: -1 } },
            { $limit: 5 },
          ],
          topCustomers: [
            {
              $match: {
                isDraft: { $ne: true },
                isDeleted: { $ne: true },
              },
            },
            {
              $group: {
                _id: {
                  $cond: [
                    { $ne: [{ $ifNull: ['$customerPhone', ''] }, ''] },
                    { $ifNull: ['$customerPhone', ''] },
                    {
                      $cond: [
                        { $ne: [{ $ifNull: ['$customerEmail', ''] }, ''] },
                        { $ifNull: ['$customerEmail', ''] },
                        { $toString: '$_id' },
                      ],
                    },
                  ],
                },
                name: { $first: '$customerName' },
                phone: { $first: '$customerPhone' },
                email: { $first: '$customerEmail' },
                totalSpent: { $sum: '$totalAmount' },
                ordersCount: { $sum: 1 },
              },
            },
            { $sort: { totalSpent: -1 } },
            { $limit: 5 },
          ],
        },
      },
    ]),
    Product.aggregate([
      {
        $facet: {
          counts: [
            {
              $group: {
                _id: null,
                totalProducts: { $sum: 1 },
                liveProducts: {
                  $sum: {
                    $cond: [{ $eq: ['$showOnStore', true] }, 1, 0],
                  },
                },
              },
            },
          ],
          topVendors: [
            { $match: { showOnStore: true, vendors: { $exists: true, $ne: [] } } },
            { $unwind: '$vendors' },
            {
              $group: {
                _id: {
                  vendorId: '$vendors.vendorId',
                  name: '$vendors.name',
                  shopNumber: '$vendors.shopNumber',
                },
                totalLiveItems: { $sum: 1 },
              },
            },
            { $sort: { totalLiveItems: -1, '_id.name': 1 } },
            { $limit: 5 },
          ],
        },
      },
    ]),
    Review.find().sort({ createdAt: -1 }).limit(5).populate('productId', 'Name images').lean(),
    loadLowStock(),
  ]);

  const orderDashboard = orderDashboardAgg?.[0] || {};
  const productDashboard = productDashboardAgg?.[0] || {};
  const totals = orderDashboard.totals?.[0] || {};
  const productCounts = productDashboard.counts?.[0] || {};
  const recentOrders = Array.isArray(orderDashboard.recentOrders) ? orderDashboard.recentOrders : [];
  const topVendorsAgg = Array.isArray(productDashboard.topVendors) ? productDashboard.topVendors : [];
  const { threshold: lowStockThreshold, products: lowStockProductsAgg } = lowStock;

  return {
    summary: {
      totalOrders: Number(totals.totalOrders || 0),
      pendingOrders: Number(totals.pendingOrders || 0),
      totalProducts: Number(productCounts.totalProducts || 0),
      liveProducts: Number(productCounts.liveProducts || 0),
      totalRevenue: Number(totals.totalRevenue || 0),
      totalCustomers: Number(orderDashboard.customers?.[0]?.count || 0),
      dailyConfirmedOrders: Number(orderDashboard.dailyConfirmedOrders?.[0]?.count || 0),
      draftOrders: Number(orderDashboard.draftCount?.[0]?.count || 0),
      confirmedOrders: Number(orderDashboard.confirmedCount?.[0]?.count || 0),
      shippedOrders: Number(orderDashboard.shippedCount?.[0]?.count || 0),
      outForDeliveryOrders: Number(orderDashboard.outForDeliveryCount?.[0]?.count || 0),
      lowStockCount: lowStockProductsAgg.length,
    },
    recentOrders: recentOrders.map(toOrderSummaryRow),
    topProducts: Array.isArray(orderDashboard.topProducts) ? orderDashboard.topProducts : [],
    topVendors: topVendorsAgg.map((entry) => ({
      vendorId: entry?._id?.vendorId?.toString?.() || '',
      name: String(entry?._id?.name || '').trim(),
      shopNumber: String(entry?._id?.shopNumber || '').trim(),
      totalLiveItems: Number(entry?.totalLiveItems || 0),
    })).filter((entry) => entry.name),
    topCustomers: Array.isArray(orderDashboard.topCustomers) ? orderDashboard.topCustomers : [],
    lowStockThreshold,
    lowStockProducts: lowStockProductsAgg.map((p) => ({
      _id: p._id.toString(),
      name: p.Name,
      slug: p.slug,
      price: Number(p.Price || 0),
      stockQuantity: Number(p.stockQuantity || 0),
      stockStatus: p.StockStatus || 'Out of Stock',
      image: p.Images?.[0]?.url || '',
    })),
    recentReviews: (recentReviewsAgg || []).map(r => ({
      _id: r._id?.toString(),
      rating: r.rating,
      comment: r.comment,
      userName: r.userName,
      createdAt: r.createdAt?.toISOString(),
      productName: r.productId?.Name || 'Unknown Product',
      productImage: r.productId?.images?.[0] || null,
      productId: r.productId?._id?.toString() || null,
    })),
  };
}

export async function getAdminChartData(period = 'monthly') {
  await mongooseConnect();

  const now = new Date();
  now.setHours(23, 59, 59, 999);

  const safePeriod = ['weekly', 'monthly', 'yearly'].includes(String(period)) ? String(period) : 'monthly';
  const startDate = new Date(now);
  const labels = [];
  let groupByFormat = '%Y-%m-%d';

  if (safePeriod === 'weekly') {
    startDate.setDate(now.getDate() - 6);
    startDate.setHours(0, 0, 0, 0);
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      labels.push(d.toISOString().split('T')[0]);
    }
  } else if (safePeriod === 'yearly') {
    startDate.setMonth(now.getMonth() - 11);
    startDate.setDate(1);
    startDate.setHours(0, 0, 0, 0);
    groupByFormat = '%Y-%m';
    for (let i = 11; i >= 0; i -= 1) {
      const d = new Date(now);
      d.setMonth(now.getMonth() - i);
      labels.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }
  } else {
    startDate.setDate(now.getDate() - 29);
    startDate.setHours(0, 0, 0, 0);
    for (let i = 29; i >= 0; i -= 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      labels.push(d.toISOString().split('T')[0]);
    }
  }

  const results = await Order.aggregate([
    {
      $match: {
        isDraft: { $ne: true },
        isDeleted: { $ne: true },
        createdAt: { $gte: startDate, $lte: now },
      },
    },
    {
      $group: {
        _id: {
          $dateToString: { format: groupByFormat, date: '$createdAt' },
        },
        revenue: { $sum: '$totalAmount' },
        orders: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const dataMap = new Map(
    (Array.isArray(results) ? results : []).map((row) => [row._id, { revenue: Number(row.revenue || 0), orders: Number(row.orders || 0) }])
  );

  return labels.map((dateLabel) => {
    const data = dataMap.get(dateLabel) || { revenue: 0, orders: 0 };
    let displayLabel = dateLabel;

    if (safePeriod === 'weekly') {
      displayLabel = new Date(dateLabel).toLocaleDateString('en-US', { weekday: 'short' });
    } else if (safePeriod === 'monthly') {
      displayLabel = new Date(dateLabel).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } else if (safePeriod === 'yearly') {
      const [year, month] = dateLabel.split('-');
      const d = new Date(Number(year), Number(month) - 1, 1);
      displayLabel = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    }

    return {
      rawDate: dateLabel,
      date: displayLabel,
      revenue: data.revenue,
      orders: data.orders,
    };
  });
}

export async function getAdminSettings() {
  await mongooseConnect();

  let settings = await Settings.findOne({ singletonKey: SETTINGS_KEY }).sort({ updatedAt: -1 }).lean();
  if (!settings) {
    settings = await Settings.create({ singletonKey: SETTINGS_KEY });
    settings = settings.toObject();
  }

  return {
    _id: settings._id.toString(),
    storeName: settings.storeName || SITE_NAME,
    primaryColor: settings.primaryColor || '#015347',
    accentColor: settings.accentColor || '#10b981',
    marqueeText: settings.marqueeText || '',
    supportEmail: settings.supportEmail || '',
    businessAddress: settings.businessAddress || '',
    lightLogoUrl: normalizeLogoUrl(settings.lightLogoUrl),
    darkLogoUrl: normalizeLogoUrl(settings.darkLogoUrl),
    faviconSizePx: normalizeFaviconSize(settings.faviconSizePx),
    faviconUrl: normalizeFaviconUrl(settings.faviconUrl, settings.faviconSizePx),
    logoScalePercent: Math.min(200, Math.max(60, Number(settings.logoScalePercent || 100))),
    emailLogoScalePercent: Math.min(200, Math.max(40, Number(settings.emailLogoScalePercent || 100))),
    invoiceLogoScalePercent: Math.min(200, Math.max(40, Number(settings.invoiceLogoScalePercent || 100))),
    whatsappNumber: settings.whatsappNumber || '',
    facebookPageUrl: settings.facebookPageUrl || '',
    instagramUrl: settings.instagramUrl || '',
    trackingEnabled: settings.trackingEnabled === true,
    facebookPixelId: settings.facebookPixelId || '',
    facebookConversionsApiToken: settings.facebookConversionsApiToken || '',
    facebookTestEventCode: settings.facebookTestEventCode || '',
    tiktokPixelId: settings.tiktokPixelId || '',
    tiktokAccessToken: settings.tiktokAccessToken || '',
    karachiDeliveryFee: Number(settings.karachiDeliveryFee || 200),
    outsideKarachiDeliveryFee: Number(settings.outsideKarachiDeliveryFee || 300),
    freeShippingThreshold: Number(settings.freeShippingThreshold || 5000),
    announcementBarEnabled: settings.announcementBarEnabled ?? true,
    announcementBarText: settings.announcementBarText || '',
    announcementBarMessages: normalizeAnnouncementMessages(settings.announcementBarMessages, settings.announcementBarText),
    homepageSectionOrder: Array.isArray(settings.homepageSectionOrder) ? settings.homepageSectionOrder : [],
    customPages: mergeCustomPages(settings.customPages),
    enableSecondaryNoc: settings.enableSecondaryNoc === true,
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
  const StockRequest = (await import('@/models/StockRequest')).default;
  
  const query = {};
  if (status !== 'all') {
    query.status = status;
  }
  if (productSearch) {
    query.productName = { $regex: productSearch, $options: 'i' };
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

/** Not tied to orders, because then every order would make the next homepage visitor wait. */
export async function getStoreStats() {
  'use cache';
  cacheLife('hours');

  try {
    await mongooseConnect();
    // Only numbers that can be proven from the database: delivered orders, the distinct
    // phone numbers behind them, and approved customer reviews.
    const Review = (await import('@/models/Review')).default;
    const deliveredFilter = { status: 'Delivered', isDraft: { $ne: true }, isDeleted: { $ne: true } };
    const approvedReviews = { $or: [{ status: 'Approved' }, { isApproved: true }] };

    const [deliveredOrders, customersAgg, reviewCount, positiveReviewCount] = await Promise.all([
      Order.countDocuments(deliveredFilter).exec(),
      Order.aggregate([
        { $match: { ...deliveredFilter, customerPhone: { $nin: [null, ''] } } },
        { $group: { _id: { $substrCP: ['$customerPhone', 0, 64] } } },
        { $count: 'count' },
      ]),
      Review.countDocuments(approvedReviews).exec(),
      Review.countDocuments({ ...approvedReviews, rating: { $gte: 4 } }).exec(),
    ]);

    return {
      deliveredOrders: Math.max(0, Number(deliveredOrders) || 0),
      customers: Math.max(0, Number(customersAgg[0]?.count) || 0),
      reviewCount: Math.max(0, Number(reviewCount) || 0),
      positiveReviewCount: Math.max(0, Number(positiveReviewCount) || 0),
    };
  } catch (error) {
    console.error('Failed to fetch store stats:', error);
    return { deliveredOrders: 0, customers: 0, reviewCount: 0, positiveReviewCount: 0 };
  }
}

/** Counts for the dashboard's "Needs attention" list. Read live so it is never stale. */
export async function getAdminTodo() {
  await mongooseConnect();
  const open = { isDeleted: { $ne: true }, isDraft: { $ne: true } };

  const [bankPending, newOrders, inProcess, packed, outOfStock, noPhoto] = await Promise.all([
    Order.countDocuments({ ...open, paymentStatus: 'Pending Bank Verification', status: { $ne: 'Returned' } }),
    Order.countDocuments({ ...open, status: getOrderStatusQueryValue('Order Confirmed') }),
    Order.countDocuments({ ...open, status: getOrderStatusQueryValue('In Process') }),
    Order.countDocuments({ ...open, status: getOrderStatusQueryValue('Packed') }),
    Product.countDocuments({ showOnStore: true, StockStatus: 'Out of Stock' }),
    // The storefront only shows https images, so anything else looks like a missing photo.
    Product.find({ showOnStore: true, 'Images.url': { $not: /^https:/ } }).select('Name').limit(5).lean(),
  ]);

  return {
    bankPending,
    newOrders,
    inProcess,
    packed,
    outOfStock,
    noPhoto: noPhoto.map((p) => ({ id: String(p._id), name: p.Name || 'Unnamed product' })),
  };
}
