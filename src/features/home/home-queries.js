import 'server-only';
import { homeTags } from '@/features/home/home-cache';
import { COVER_PHOTOS_KEY } from '@/features/home/home-config';
import { categoryTags } from '@/features/category/category-cache';
import { productTags } from '@/features/product/product-cache';
import mongoose from 'mongoose';
import { cacheLife, cacheTag } from 'next/cache';
import Category from '@/models/Category';
import CoverPhoto from '@/models/CoverPhoto';
import HomePage from '@/models/HomePage';
import Order from '@/models/Order';
import Review from '@/models/Review';
import { approvedReviewFilter } from '@/features/review/review-status';
import { activeDiscountMongoFilter } from '@/features/product/product-discount';
import mongooseConnect from '@/lib/mongooseConnect';
import { optimizeCloudinaryUrl } from '@/lib/cloudinaryImage';
import { HOME_PAGE_SINGLETON_KEY, HOME_PAGE_PRODUCT_COLLECTIONS, normalizeHomePageSections } from '@/features/home/home-sections';
import { getProductCategories } from '@/features/product/product-categories';
import { withoutAdminFields, getCategoriesRaw } from '@/features/category/category-queries';
import { toProductCardItem, loadProducts, findProductCards } from '@/features/product/product-queries';
import { getSettingsRaw } from '@/features/settings/settings-queries';
import { getStorefrontTestimonials } from '@/features/review/review-queries';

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
      { $match: approvedReviewFilter },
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
  cacheTag(homeTags.storefront, categoryTags.all, productTags.all, productTags.lists);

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
    const requestedCategoryIds = new Set(categorySectionIds);

    for (const product of categoryProducts) {
      const cardItem = toProductCardItem(product);

      for (const category of getProductCategories(product)) {
        const categoryId = String(category._id || '');
        if (!categoryId || !requestedCategoryIds.has(categoryId)) continue;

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
    const approvedReviews = approvedReviewFilter;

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
