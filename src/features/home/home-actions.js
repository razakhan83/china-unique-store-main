'use server';

import { revalidatePath, revalidateTag, updateTag } from 'next/cache';
import { getServerSession } from 'next-auth';
import { homeTags } from '@/features/home/home-cache';
import {
  cleanText,
  COVER_PHOTOS_KEY,
  createSectionId,
  safeNumber,
  serializeHomePageDocument,
} from '@/features/home/home-config';
import {
  HOME_PAGE_PRODUCT_COLLECTIONS,
  HOME_PAGE_SECTION_TYPES,
  HOME_PAGE_SINGLETON_KEY,
} from '@/features/home/home-sections';
import { authOptions } from '@/features/user/user-auth';
import { hasPermission } from '@/features/user/user-permissions';
import mongooseConnect from '@/lib/mongooseConnect';
import { ensureAssetBlurData } from '@/lib/serverImageBlur';
import CoverPhoto from '@/models/CoverPhoto';
import HomePage from '@/models/HomePage';

// ---------------------------------------------------------------------------
// Home page sections
// ---------------------------------------------------------------------------

function toAssetInput(asset, imageDataUrl = '') {
  const source = asset && typeof asset === 'object' ? asset : {};
  const url = cleanText(source.url || source.image);
  const publicId = cleanText(source.publicId || source.public_id);
  const blurDataURL = cleanText(source.blurDataURL);
  const inlineDataUrl = cleanText(source.imageDataUrl || imageDataUrl);

  if (!url && !inlineDataUrl) return null;

  return {
    ...(url ? { url } : {}),
    ...(publicId ? { publicId } : {}),
    ...(blurDataURL ? { blurDataURL } : {}),
    ...(inlineDataUrl ? { imageDataUrl: inlineDataUrl } : {}),
  };
}

async function normalizeHeroSlides(slides = []) {
  if (!Array.isArray(slides)) return [];

  const normalized = await Promise.all(
    slides.map(async (slide, index) => {
      const desktopImage = await ensureAssetBlurData(
        toAssetInput(slide?.desktopImage, slide?.desktopImageDataUrl || slide?.imageDataUrl),
      );
      if (!desktopImage) return null;

      const mobileImage = await ensureAssetBlurData(
        toAssetInput(slide?.mobileImage, slide?.mobileImageDataUrl),
      );
      const tabletImage = await ensureAssetBlurData(
        toAssetInput(slide?.tabletImage, slide?.tabletImageDataUrl),
      );

      return {
        desktopImage,
        mobileImage: mobileImage || desktopImage,
        ...(tabletImage ? { tabletImage } : {}),
        alt: cleanText(slide?.alt),
        link: cleanText(slide?.link),
        sortOrder: index,
      };
    }),
  );

  return normalized.filter(Boolean);
}

async function normalizeBannerImages(images = []) {
  if (!Array.isArray(images)) return [];

  const normalized = await Promise.all(
    images.map(async (entry) => {
      const image = await ensureAssetBlurData(
        toAssetInput(entry?.image, entry?.imageDataUrl),
      );

      if (!image) return null;

      return {
        image,
        link: cleanText(entry?.link),
        alt: cleanText(entry?.alt),
      };
    }),
  );

  return normalized.filter(Boolean);
}

async function normalizeSectionForSave(section, index) {
  const type = HOME_PAGE_SECTION_TYPES.includes(section?.type) ? section.type : 'CategoriesGrid';
  const baseSection = {
    id: cleanText(section?.id) || createSectionId(type, index),
    type,
    order: index,
    isEnabled: section?.isEnabled !== false,
    title: cleanText(section?.title),
    description: cleanText(section?.description),
    link: cleanText(section?.link),
    alt: cleanText(section?.alt),
  };

  if (type === 'HeroSlider') {
    return {
      ...baseSection,
      slides: await normalizeHeroSlides(section?.slides),
    };
  }

  if (type === 'ProductBanner') {
    const desktopImages = await normalizeBannerImages([
      section?.desktopImages?.[0],
      section?.desktopImages?.[1],
    ]);
    const mobileImageAsset = await ensureAssetBlurData(
      toAssetInput(section?.mobileImage?.image, section?.mobileImage?.imageDataUrl || section?.mobileImageDataUrl),
    );

    return {
      ...baseSection,
      desktopImages: desktopImages.filter(Boolean),
      ...(mobileImageAsset
        ? {
            mobileImage: {
              image: mobileImageAsset,
              link: cleanText(section?.mobileImage?.link),
              alt: cleanText(section?.mobileImage?.alt),
            },
          }
        : {}),
    };
  }

  if (type === 'VideoCatalog') {
    const pcVideo = section?.pcVideo && typeof section.pcVideo === 'object' ? section.pcVideo : null;
    const mobileVideo = section?.mobileVideo && typeof section.mobileVideo === 'object' ? section.mobileVideo : null;

    return {
      ...baseSection,
      pcVideo: pcVideo ? {
        url: cleanText(pcVideo.url),
        publicId: cleanText(pcVideo.publicId || pcVideo.public_id),
      } : null,
      mobileVideo: mobileVideo ? {
        url: cleanText(mobileVideo.url),
        publicId: cleanText(mobileVideo.publicId || mobileVideo.public_id),
      } : null,
    };
  }

  if (type === 'ScrollableBannerCarousel') {
    return {
      ...baseSection,
      carouselBanners: await normalizeBannerImages(section?.carouselBanners),
    };
  }

  if (type === 'ProductGridByCategory') {
    return {
      ...baseSection,
      categoryId: cleanText(section?.categoryId),
      productLimit: Math.min(24, Math.max(1, safeNumber(section?.productLimit, 8))),
    };
  }

  if (type === 'ProductCollection') {
    return {
      ...baseSection,
      collectionKey: HOME_PAGE_PRODUCT_COLLECTIONS.includes(cleanText(section?.collectionKey))
        ? cleanText(section?.collectionKey)
        : 'new-arrivals',
      productLimit: Math.min(24, Math.max(1, safeNumber(section?.productLimit, 8))),
    };
  }

  return baseSection;
}

/** Saves the home page layout: `{ sections: [...] }`. */
export async function updateHomePageAction(payload) {
  try {
    const session = await getServerSession(authOptions);
    if (!hasPermission(session, 'editProducts')) {
      return { success: false, error: 'Unauthorized' };
    }
    // Without this check a broken request would empty the home page.
    if (!Array.isArray(payload?.sections)) {
      return { success: false, error: 'Invalid data format' };
    }

    await mongooseConnect();

    const sections = await Promise.all(payload.sections.map((section, index) => normalizeSectionForSave(section, index)));

    const homePage = await HomePage.findOneAndUpdate(
      { singletonKey: HOME_PAGE_SINGLETON_KEY },
      { $set: { sections } },
      { new: true, upsert: true, runValidators: true },
    ).lean();

    updateTag(homeTags.storefront);
    revalidateTag(homeTags.page, 'max');
    revalidateTag(homeTags.sections, 'max');
    revalidatePath('/');

    return {
      success: true,
      data: JSON.parse(JSON.stringify(serializeHomePageDocument(homePage))),
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ---------------------------------------------------------------------------
// Cover photos
// ---------------------------------------------------------------------------

function normalizeCoverAsset(asset, fallback = null) {
  const source = asset && typeof asset === 'object' ? asset : {};
  const fallbackSource = fallback && typeof fallback === 'object' ? fallback : {};
  const url = String(source.url || fallbackSource.url || '').trim();
  if (!url) return null;

  return {
    url,
    publicId: String(source.publicId || fallbackSource.publicId || '').trim(),
    blurDataURL: String(source.blurDataURL || fallbackSource.blurDataURL || '').trim(),
  };
}

async function normalizeCoverSlides(input) {
  if (!Array.isArray(input)) return [];

  const slides = await Promise.all(
    input.map(async (item, index) => {
      const desktopImage = await ensureAssetBlurData(normalizeCoverAsset(item?.desktopImage || item, item), {
        imageDataUrl: item?.desktopImage?.imageDataUrl || item?.imageDataUrl || '',
      });
      if (!desktopImage) return null;

      const slide = {
        desktopImage,
        alt: String(item?.alt || '').trim(),
        sortOrder: Number(item?.sortOrder ?? index) || 0,
      };

      const tabletImage = await ensureAssetBlurData(normalizeCoverAsset(item?.tabletImage), {
        imageDataUrl: item?.tabletImage?.imageDataUrl || '',
      });
      const mobileImage = await ensureAssetBlurData(normalizeCoverAsset(item?.mobileImage), {
        imageDataUrl: item?.mobileImage?.imageDataUrl || '',
      });

      if (tabletImage) slide.tabletImage = tabletImage;
      if (mobileImage) slide.mobileImage = mobileImage;

      return slide;
    }),
  );

  return slides.filter(Boolean);
}

/** Saves the cover photos: `{ slides: [...] }`. */
export async function updateCoverPhotosAction(payload) {
  try {
    const session = await getServerSession(authOptions);
    if (!hasPermission(session, 'editProducts')) {
      return { success: false, error: 'Unauthorized Access' };
    }
    if (!Array.isArray(payload?.slides)) {
      return { success: false, error: 'Invalid data format' };
    }

    await mongooseConnect();

    const slides = await normalizeCoverSlides(payload.slides);

    const coverPhoto = await CoverPhoto.findOneAndUpdate(
      { singletonKey: COVER_PHOTOS_KEY },
      { $set: { slides } },
      { new: true, upsert: true, runValidators: true },
    ).lean();

    updateTag(homeTags.storefront);
    revalidateTag(homeTags.coverPhotos, 'max');
    updateTag(homeTags.sections);
    revalidatePath('/');

    return { success: true, data: JSON.parse(JSON.stringify(coverPhoto)) };
  } catch (error) {
    return { success: false, error: error.message };
  }
}
