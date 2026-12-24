'use server';

import { updateTag } from 'next/cache';
import { getServerSession } from 'next-auth';
import mongoose from 'mongoose';
import { z } from 'zod';
import { categoryTags } from '@/features/category/category-cache';
import { homeTags } from '@/features/home/home-cache';
import { productTags } from '@/features/product/product-cache';
import { authOptions } from '@/features/user/user-auth';
import { hasPermission } from '@/features/user/user-permissions';
import { optimizeCloudinaryUrl } from '@/lib/cloudinaryImage';
import { generateBlurDataURLFromDataUrl, generateBlurDataURLFromRemoteUrl } from '@/lib/imagePlaceholders';
import { actionFailure } from '@/lib/actionFailure';
import mongooseConnect from '@/lib/mongooseConnect';
import Category from '@/models/Category';
import Product from '@/models/Product';

const text = z.string().nullish().transform((value) => value ?? undefined);
const limit = z.union([z.number(), z.string()]).optional();
const flag = z.union([z.boolean(), z.enum(['true', 'false'])]).optional();
const REQUIRED_NAME = 'Category name is required';

const categoryFields = {
  image: text,
  imagePublicId: text,
  blurDataURL: text,
  imageDataUrl: text,
  secondaryImage: text,
  secondaryImagePublicId: text,
  secondaryBlurDataURL: text,
  secondaryImageDataUrl: text,
  tertiaryImage: text,
  tertiaryImagePublicId: text,
  tertiaryBlurDataURL: text,
  tertiaryImageDataUrl: text,
  bgColor: text,
  sortOrder: limit,
  isEnabled: flag,
  showOnHome: flag,
  storefrontProductLimit: limit,
  featuredProductIds: z.array(z.string()).optional(),
  showcaseSelectionMode: z.string().optional(),
};
const categoryName = z.string(REQUIRED_NAME).trim().min(1, REQUIRED_NAME);
const newCategorySchema = z.object({ ...categoryFields, name: categoryName });
const categoryChangesSchema = z.object({ ...categoryFields, name: categoryName.optional() });
const categoryOrderSchema = z.object({
  orderedIds: z.array(z.string().refine((id) => mongoose.Types.ObjectId.isValid(id))),
});

function slugifyCategory(name = '') {
  return String(name)
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-');
}

/** ObjectIds and dates become text, the way the client expects them. */
function toPlain(value) {
  return JSON.parse(JSON.stringify(value));
}

function toSaveError(error) {
  if (error.code === 11000) return { success: false, error: 'Category already exists' };
  return actionFailure(error, 'Saving a category failed', 'Could not save the category. Please try again.');
}

export async function createCategoryAction(payload) {
  try {
    const session = await getServerSession(authOptions);
    if (!hasPermission(session, 'editProducts')) {
      return { success: false, error: 'Unauthorized' };
    }

    await mongooseConnect();
    const parsed = newCategorySchema.safeParse(payload);
    if (!parsed.success) return { success: false, error: parsed.error.issues[0].message };
    const body = parsed.data;
    const { name } = body;

    // Auto-assign sortOrder to end of list
    const count = await Category.countDocuments();
    const image = String(body.image || '').trim();
    const imagePublicId = String(body.imagePublicId || '').trim();
    let blurDataURL = String(body.blurDataURL || '').trim();

    const secondaryImage = String(body.secondaryImage || '').trim();
    const secondaryImagePublicId = String(body.secondaryImagePublicId || '').trim();
    let secondaryBlurDataURL = String(body.secondaryBlurDataURL || '').trim();

    const tertiaryImage = String(body.tertiaryImage || '').trim();
    const tertiaryImagePublicId = String(body.tertiaryImagePublicId || '').trim();
    let tertiaryBlurDataURL = String(body.tertiaryBlurDataURL || '').trim();

    if (image && !blurDataURL && body.imageDataUrl) {
      blurDataURL = await generateBlurDataURLFromDataUrl(body.imageDataUrl);
    }

    if (image && !blurDataURL) {
      blurDataURL = await generateBlurDataURLFromRemoteUrl(image);
    }

    if (secondaryImage && !secondaryBlurDataURL && body.secondaryImageDataUrl) {
      secondaryBlurDataURL = await generateBlurDataURLFromDataUrl(body.secondaryImageDataUrl);
    }

    if (secondaryImage && !secondaryBlurDataURL) {
      secondaryBlurDataURL = await generateBlurDataURLFromRemoteUrl(secondaryImage);
    }

    if (tertiaryImage && !tertiaryBlurDataURL && body.tertiaryImageDataUrl) {
      tertiaryBlurDataURL = await generateBlurDataURLFromDataUrl(body.tertiaryImageDataUrl);
    }

    if (tertiaryImage && !tertiaryBlurDataURL) {
      tertiaryBlurDataURL = await generateBlurDataURLFromRemoteUrl(tertiaryImage);
    }

    const category = await Category.create({
      name,
      slug: slugifyCategory(name),
      image,
      imagePublicId,
      blurDataURL,
      secondaryImage,
      secondaryImagePublicId,
      secondaryBlurDataURL,
      tertiaryImage,
      tertiaryImagePublicId,
      tertiaryBlurDataURL,
      bgColor: String(body.bgColor || '').trim(),
      sortOrder: Number(body.sortOrder ?? count) || 0,
      isEnabled: body.isEnabled !== false,
      showOnHome: body.showOnHome !== false,
    });
    updateTag(categoryTags.all);
    updateTag(homeTags.storefront);

    return {
      success: true,
      data: toPlain({
        ...category.toObject(),
        _id: category._id.toString(),
        image: optimizeCloudinaryUrl(category.image || ''),
        blurDataURL: category.blurDataURL || '',
        secondaryImage: optimizeCloudinaryUrl(category.secondaryImage || ''),
        secondaryBlurDataURL: category.secondaryBlurDataURL || '',
        tertiaryImage: optimizeCloudinaryUrl(category.tertiaryImage || ''),
        tertiaryBlurDataURL: category.tertiaryBlurDataURL || '',
        bgColor: category.bgColor || '',
        productCount: 0,
        showOnHome: category.showOnHome !== false,
      }),
    };
  } catch (error) {
    return toSaveError(error);
  }
}

/** Saves the order of the categories: `{ orderedIds: [...] }`. */
export async function reorderCategoriesAction(payload) {
  try {
    const session = await getServerSession(authOptions);
    if (!hasPermission(session, 'editProducts')) {
      return { success: false, error: 'Unauthorized' };
    }

    await mongooseConnect();
    const parsed = categoryOrderSchema.safeParse(payload);
    if (!parsed.success) return { success: false, error: 'Invalid data format' };
    const { orderedIds } = parsed.data;

    // Bulk update the sortOrder for each category based on its index in the array
    const bulkOps = orderedIds.map((id, index) => ({
      updateOne: {
        filter: { _id: String(id) },
        update: { $set: { sortOrder: index } },
      },
    }));

    if (bulkOps.length > 0) {
      await Category.bulkWrite(bulkOps);
    }

    updateTag(homeTags.storefront);
    updateTag(categoryTags.all);
    updateTag(productTags.all);

    return { success: true };
  } catch (error) {
    console.error('Error reordering categories:', error);
    return { success: false, error: 'Internal server error' };
  }
}

/** Changes only the fields present in `payload`. */
export async function updateCategoryAction(id, payload) {
  try {
    const session = await getServerSession(authOptions);
    if (!hasPermission(session, 'editProducts')) {
      return { success: false, error: 'Unauthorized' };
    }

    await mongooseConnect();

    if (!id) {
      return { success: false, error: 'Category ID is required' };
    }

    const parsed = categoryChangesSchema.safeParse(payload);
    if (!parsed.success) return { success: false, error: parsed.error.issues[0].message };
    const body = parsed.data;

    const existingCategory = await Category.findById(String(id));
    if (!existingCategory) {
      return { success: false, error: 'Category not found' };
    }

    const image = body.image !== undefined ? String(body.image).trim() : existingCategory.image;
    const imagePublicId = body.imagePublicId !== undefined ? String(body.imagePublicId).trim() : existingCategory.imagePublicId;
    let blurDataURL = body.blurDataURL !== undefined ? String(body.blurDataURL).trim() : existingCategory.blurDataURL;

    const secondaryImage = body.secondaryImage !== undefined ? String(body.secondaryImage).trim() : existingCategory.secondaryImage;
    const secondaryImagePublicId = body.secondaryImagePublicId !== undefined ? String(body.secondaryImagePublicId).trim() : existingCategory.secondaryImagePublicId;
    let secondaryBlurDataURL = body.secondaryBlurDataURL !== undefined ? String(body.secondaryBlurDataURL).trim() : existingCategory.secondaryBlurDataURL;

    const tertiaryImage = body.tertiaryImage !== undefined ? String(body.tertiaryImage).trim() : existingCategory.tertiaryImage;
    const tertiaryImagePublicId = body.tertiaryImagePublicId !== undefined ? String(body.tertiaryImagePublicId).trim() : existingCategory.tertiaryImagePublicId;
    let tertiaryBlurDataURL = body.tertiaryBlurDataURL !== undefined ? String(body.tertiaryBlurDataURL).trim() : existingCategory.tertiaryBlurDataURL;

    // Only regenerate blur URL if the image actually changed and no blur URL was explicitly provided
    if (body.image !== undefined && !body.blurDataURL) {
      if (body.imageDataUrl) {
        blurDataURL = await generateBlurDataURLFromDataUrl(body.imageDataUrl);
      } else if (image) {
        blurDataURL = await generateBlurDataURLFromRemoteUrl(image);
      } else {
        blurDataURL = '';
      }
    }

    if (body.secondaryImage !== undefined && !body.secondaryBlurDataURL) {
      if (body.secondaryImageDataUrl) {
        secondaryBlurDataURL = await generateBlurDataURLFromDataUrl(body.secondaryImageDataUrl);
      } else if (secondaryImage) {
        secondaryBlurDataURL = await generateBlurDataURLFromRemoteUrl(secondaryImage);
      } else {
        secondaryBlurDataURL = '';
      }
    }

    if (body.tertiaryImage !== undefined && !body.tertiaryBlurDataURL) {
      if (body.tertiaryImageDataUrl) {
        tertiaryBlurDataURL = await generateBlurDataURLFromDataUrl(body.tertiaryImageDataUrl);
      } else if (tertiaryImage) {
        tertiaryBlurDataURL = await generateBlurDataURLFromRemoteUrl(tertiaryImage);
      } else {
        tertiaryBlurDataURL = '';
      }
    }

    const nextName = body.name ?? existingCategory.name;

    existingCategory.name = nextName;
    existingCategory.slug = slugifyCategory(nextName);
    existingCategory.image = image;
    existingCategory.imagePublicId = imagePublicId;
    existingCategory.blurDataURL = blurDataURL;
    existingCategory.secondaryImage = secondaryImage;
    existingCategory.secondaryImagePublicId = secondaryImagePublicId;
    existingCategory.secondaryBlurDataURL = secondaryBlurDataURL;
    existingCategory.tertiaryImage = tertiaryImage;
    existingCategory.tertiaryImagePublicId = tertiaryImagePublicId;
    existingCategory.tertiaryBlurDataURL = tertiaryBlurDataURL;
    if (body.bgColor !== undefined) {
      existingCategory.bgColor = String(body.bgColor).trim();
    }
    if (body.isEnabled !== undefined) {
      existingCategory.isEnabled = body.isEnabled === true || body.isEnabled === 'true';
    }
    if (body.showOnHome !== undefined) {
      existingCategory.showOnHome = body.showOnHome === true || body.showOnHome === 'true';
    }
    if (body.storefrontProductLimit !== undefined) {
      const parsedLimit = Number(body.storefrontProductLimit);
      existingCategory.storefrontProductLimit = Number.isFinite(parsedLimit)
        ? Math.min(24, Math.max(1, parsedLimit))
        : 8;
    }
    if (body.featuredProductIds !== undefined) {
      existingCategory.featuredProductIds = Array.isArray(body.featuredProductIds)
        ? body.featuredProductIds.filter(Boolean).map(String)
        : [];
    }
    if (body.showcaseSelectionMode !== undefined) {
      existingCategory.showcaseSelectionMode = ['pinned_first', 'curated_only', 'latest'].includes(body.showcaseSelectionMode)
        ? body.showcaseSelectionMode
        : 'pinned_first';
    }

    await existingCategory.save();
    updateTag(categoryTags.all);
    updateTag(homeTags.storefront);
    updateTag(productTags.all);

    const productCount = await Product.countDocuments({ Category: existingCategory._id });

    return {
      success: true,
      data: toPlain({
        ...existingCategory.toObject(),
        _id: existingCategory._id.toString(),
        image: optimizeCloudinaryUrl(existingCategory.image || ''),
        blurDataURL: existingCategory.blurDataURL || '',
        secondaryImage: optimizeCloudinaryUrl(existingCategory.secondaryImage || ''),
        secondaryBlurDataURL: existingCategory.secondaryBlurDataURL || '',
        tertiaryImage: optimizeCloudinaryUrl(existingCategory.tertiaryImage || ''),
        tertiaryBlurDataURL: existingCategory.tertiaryBlurDataURL || '',
        bgColor: existingCategory.bgColor || '',
        productCount,
        showOnHome: existingCategory.showOnHome !== false,
        storefrontProductLimit: Math.min(24, Math.max(1, Number(existingCategory.storefrontProductLimit || 8))),
        featuredProductIds: Array.isArray(existingCategory.featuredProductIds)
          ? existingCategory.featuredProductIds.map((entry) => (entry?._id ? entry._id.toString() : entry.toString())).filter(Boolean)
          : [],
        showcaseSelectionMode: existingCategory.showcaseSelectionMode || 'pinned_first',
      }),
    };
  } catch (error) {
    return toSaveError(error);
  }
}

export async function deleteCategoryAction(id) {
  try {
    const session = await getServerSession(authOptions);
    if (!hasPermission(session, 'editProducts')) {
      return { success: false, error: 'Unauthorized' };
    }

    await mongooseConnect();

    if (!id) {
      return { success: false, error: 'Category ID is required' };
    }

    const categoryToDelete = await Category.findById(String(id));
    if (!categoryToDelete) {
      return { success: false, error: 'Category not found' };
    }

    await Category.findByIdAndDelete(categoryToDelete._id);

    updateTag(categoryTags.all);
    updateTag(homeTags.storefront);
    return { success: true, message: 'Category deleted' };
  } catch (error) {
    return actionFailure(error, 'deleteCategoryAction failed', 'Could not delete the category. Please try again.');
  }
}
