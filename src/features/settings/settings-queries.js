import 'server-only';
import { settingsTags } from '@/features/settings/settings-cache';
import { cacheLife, cacheTag } from 'next/cache';
import Settings from '@/models/Settings';
import mongooseConnect from '@/lib/mongooseConnect';
import { SITE_NAME } from '@/lib/siteSeo';
import { DEFAULT_CUSTOM_PAGES, getCustomPageBySlug as findCustomPageBySlug, mergeCustomPages } from '@/features/settings/settings-custom-pages';
import { normalizeFaviconSize, normalizeFaviconUrl, normalizeLogoUrl, SETTINGS_KEY } from '@/features/settings/settings-document';
import { measureDataAccess } from '@/lib/measureDataAccess';

let hasLoggedSettingsFetchFailure = false;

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

export async function getSettingsRaw() {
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

export async function getStoreSettings() {
  'use cache';
  cacheLife('foreverish');
  cacheTag(settingsTags.all);
  return getSettingsRaw();
}

export async function getStoreCustomPageBySlug(slug = '') {
  'use cache';
  cacheLife('foreverish');
  cacheTag(settingsTags.all);

  const settings = await getSettingsRaw();
  return findCustomPageBySlug(settings.customPages, slug);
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
