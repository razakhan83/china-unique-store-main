import 'server-only';

import mongooseConnect from '@/lib/mongooseConnect';
import { optimizeCloudinaryUrl } from '@/lib/cloudinaryImage';
import { mergeCustomPages } from '@/features/settings/settings-custom-pages';
import Settings from '@/models/Settings';
import { SITE_NAME } from '@/lib/siteSeo';

// The settings document as the public settings API and the admin forms see it.
export const SETTINGS_KEY = 'site-settings';

export function normalizeAnnouncementMessages(messages = [], fallbackText = '') {
  const rawMessages = Array.isArray(messages) && messages.length > 0
    ? messages
    : String(fallbackText || '')
      .split(/\r?\n|[|•]+/)
      .map((text) => ({ text }))
      .filter((entry) => String(entry?.text || '').trim());

  return rawMessages
    .map((entry, index) => ({
      id: String(entry?.id || `announcement-${index + 1}`).trim(),
      text: String(entry?.text || '').trim(),
      isActive: entry?.isActive !== false,
    }))
    .filter((entry) => entry.text);
}

export function normalizeLogoUrl(value = '') {
  return optimizeCloudinaryUrl(String(value || '').trim(), {
    format: 'auto',
    quality: 'auto',
  });
}

export function normalizeFaviconSize(value) {
  return Math.min(256, Math.max(32, Number(value) || 64));
}

export function normalizeFaviconUrl(value = '', size = 64) {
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

export function normalizeLogoScalePercent(value, fallback = 100) {
  return Math.min(200, Math.max(40, Number(value) || fallback));
}

export function serializeSettings(settings) {
  return {
    _id: settings._id?.toString() ?? null,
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
    emailLogoScalePercent: normalizeLogoScalePercent(settings.emailLogoScalePercent, 100),
    invoiceLogoScalePercent: normalizeLogoScalePercent(settings.invoiceLogoScalePercent, 100),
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
    codEnabled: settings.codEnabled !== false,
    bankDepositEnabled: settings.bankDepositEnabled === true,
    bankDepositAccountDetails: settings.bankDepositAccountDetails || '',
    taxEnabled: settings.taxEnabled === true,
    taxRatePercent: Number(settings.taxRatePercent || 0),
    lowStockThreshold: Number(settings.lowStockThreshold ?? 5),
    whatsappTemplates: settings.whatsappTemplates || {},
    emailTemplates: settings.emailTemplates || {},
    navigationMenuItems: Array.isArray(settings.navigationMenuItems) ? settings.navigationMenuItems : [],
    urlRedirects: Array.isArray(settings.urlRedirects) ? settings.urlRedirects : [],
    enableSecondaryNoc: settings.enableSecondaryNoc === true,
    announcementBarMessages: normalizeAnnouncementMessages(
      settings.announcementBarMessages,
      settings.announcementBarText
    ),
    homepageSectionOrder: Array.isArray(settings.homepageSectionOrder) ? settings.homepageSectionOrder : [],
    customPages: mergeCustomPages(settings.customPages),
  };
}

export function serializeAdminSettings(settings) {
  return {
    ...serializeSettings(settings),
    facebookConversionsApiToken: settings.facebookConversionsApiToken || '',
    facebookTestEventCode: settings.facebookTestEventCode || '',
    tiktokAccessToken: settings.tiktokAccessToken || '',
  };
}

/** Uncached. Returns the defaults, without saving them, when nothing is stored yet. */
export async function getPublicSettings() {
  await mongooseConnect();

  // Only the authorized update persists the initial settings.
  let settings = await Settings.findOne({ singletonKey: SETTINGS_KEY }).sort({ updatedAt: -1 }).lean();

  if (!settings) {
    settings = new Settings({ singletonKey: SETTINGS_KEY }).toObject();
    settings._id = null;
  }

  return serializeSettings(settings);
}
