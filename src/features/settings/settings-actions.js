'use server';

import { dashboardTags } from '@/features/dashboard/dashboard-cache';
import { settingsTags } from '@/features/settings/settings-cache';
import { homeTags } from '@/features/home/home-cache';
import { hasPermission } from '@/features/user/user-permissions';
import { revalidatePath, updateTag } from 'next/cache';

import { authOptions } from '@/features/user/user-auth';
import mongooseConnect from '@/lib/mongooseConnect';
import { mergeCustomPages } from '@/features/settings/settings-custom-pages';
import { storeSettingsSchema } from '@/features/settings/settings-validation';
import {
  normalizeAnnouncementMessages,
  normalizeFaviconSize,
  normalizeFaviconUrl,
  normalizeLogoScalePercent,
  normalizeLogoUrl,
  serializeAdminSettings,
  SETTINGS_KEY,
} from '@/features/settings/settings-document';
import { getServerSession } from 'next-auth';

// ---------------------------------------------------------------------------
// Exported Server Actions
// ---------------------------------------------------------------------------

/** Saves the fields present in the payload. Used by every admin settings form. */
export async function updateStoreSettingsAction(payload) {
  try {
    const session = await getServerSession(authOptions);
    if (!hasPermission(session, 'manageSettings')) {
      return { success: false, error: 'Unauthorized Access' };
    }

    // Plain JSON only: drops undefined values and any richer type a caller could send.
    // The schema then drops every field these forms may not change.
    const parsed = storeSettingsSchema.safeParse(JSON.parse(JSON.stringify(payload ?? null)));
    if (!parsed.success) {
      const { path, message } = parsed.error.issues[0];
      return { success: false, error: path.length ? `${path.join('.')}: ${message}` : message };
    }
    const body = parsed.data;

    await mongooseConnect();
    const Settings = (await import('@/models/Settings')).default;

    const normalizedFaviconSize = body.faviconSizePx !== undefined
      ? normalizeFaviconSize(body.faviconSizePx)
      : undefined;
    // A form sends only what changed, so a new favicon can arrive without its size.
    const faviconSize = normalizedFaviconSize ?? (body.faviconUrl !== undefined
      ? (await Settings.findOne({ singletonKey: SETTINGS_KEY }, 'faviconSizePx').lean())?.faviconSizePx
      : undefined);

    const updates = {};
    for (const key of Object.keys(body)) {
      if (body[key] !== undefined) {
        updates[key] =
          key === 'announcementBarMessages'
            ? normalizeAnnouncementMessages(body[key], body.announcementBarText)
            : key === 'customPages'
              ? mergeCustomPages(body[key])
            : key === 'lightLogoUrl' || key === 'darkLogoUrl'
              ? normalizeLogoUrl(body[key])
            : key === 'faviconUrl'
              ? normalizeFaviconUrl(body[key], faviconSize)
            : key === 'faviconSizePx'
              ? normalizedFaviconSize
            : key === 'logoScalePercent'
              ? Math.min(200, Math.max(60, Number(body[key]) || 100))
            : key === 'emailLogoScalePercent' || key === 'invoiceLogoScalePercent'
              ? normalizeLogoScalePercent(body[key], 100)
            : body[key];
      }
    }

    if (
      updates.faviconUrl === undefined &&
      normalizedFaviconSize !== undefined &&
      body.faviconUrl === undefined
    ) {
      const existingSettings = await Settings.findOne({ singletonKey: SETTINGS_KEY }, 'faviconUrl').lean();
      if (existingSettings?.faviconUrl) {
        updates.faviconUrl = normalizeFaviconUrl(existingSettings.faviconUrl, normalizedFaviconSize);
      }
    }

    const settings = await Settings.findOneAndUpdate(
      { singletonKey: SETTINGS_KEY },
      { $set: updates },
      { new: true, upsert: true, runValidators: true }
    ).lean();

    updateTag(homeTags.storefront);
    updateTag(settingsTags.all); // the admin forms and the checkout must read the saved values next
    if (updates.lowStockThreshold !== undefined) updateTag(dashboardTags.all);
    updateTag(homeTags.sections);
    revalidatePath('/');

    return { success: true, data: JSON.parse(JSON.stringify(serializeAdminSettings(settings))) };
  } catch (error) {
    console.error('Failed to update store settings:', error);
    return { success: false, error: error.message };
  }
}
