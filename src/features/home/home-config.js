import 'server-only';

import CoverPhoto from '@/models/CoverPhoto';
import HomePage from '@/models/HomePage';
import { HOME_PAGE_SINGLETON_KEY } from '@/features/home/home-sections';
import mongooseConnect from '@/lib/mongooseConnect';

// The saved home page and cover photos as stored, without the products and defaults the storefront adds.

export const COVER_PHOTOS_KEY = 'home-cover-photos';

export function cleanText(value = '') {
  return String(value || '').trim();
}

export function safeNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function createSectionId(type, index) {
  const prefix = cleanText(type || 'section').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
  return `${prefix}-${index + 1}`;
}

export function serializeHomePageDocument(document) {
  return {
    _id: document._id?.toString() ?? null,
    sections: Array.isArray(document.sections)
      ? document.sections.map((section, index) => ({
          ...section,
          id: cleanText(section.id) || createSectionId(section.type, index),
          order: safeNumber(section.order, index),
        }))
      : [],
  };
}

/** Never creates the record: `_id` is null until something is saved. */
export async function getSavedHomePage() {
  await mongooseConnect();

  const homePage = await HomePage.findOne({ singletonKey: HOME_PAGE_SINGLETON_KEY }).lean();
  return serializeHomePageDocument(homePage || { sections: [] });
}

/** Never creates the record: `_id` is null until something is saved. */
export async function getSavedCoverPhotos() {
  await mongooseConnect();

  let coverPhoto = await CoverPhoto.findOne({ singletonKey: COVER_PHOTOS_KEY }).lean();
  if (!coverPhoto) {
    coverPhoto = new CoverPhoto({ singletonKey: COVER_PHOTOS_KEY }).toObject();
    coverPhoto._id = null;
  }

  coverPhoto._id = coverPhoto._id?.toString() ?? null;
  return coverPhoto;
}
