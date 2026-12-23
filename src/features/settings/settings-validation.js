import 'server-only';

import { z } from 'zod';

const text = z.string().max(10000, 'Text is too long');

// Number inputs send text. An emptied one clears the saved value, so its default applies again.
const amount = (max = 1_000_000_000) =>
  z
    .union([z.number(), z.string().trim()])
    .transform((value) => (value === '' ? null : Number(value)))
    .pipe(z.number('Enter a valid number').min(0, 'Cannot be negative').max(max, `Cannot be more than ${max}`).nullable());

const emailTemplate = z.object({
  name: text.optional(),
  shortName: text.optional(),
  color: text.optional(),
  description: text.optional(),
  subject: text.optional(),
  emailBody: z.string().max(50000, 'Text is too long').optional(),
  smsBody: text.optional(),
  isEnabled: z.boolean().optional(),
});

/** Every field the settings forms may change. Anything else that is sent (staff, admin emails) is dropped. */
export const storeSettingsSchema = z
  .object({
    storeName: text,
    supportEmail: text,
    businessAddress: text,
    whatsappNumber: text,
    facebookPageUrl: text,
    instagramUrl: text,
    facebookPixelId: text,
    facebookConversionsApiToken: text,
    facebookTestEventCode: text,
    tiktokPixelId: text,
    tiktokAccessToken: text,
    announcementBarText: text,
    bankDepositAccountDetails: text,
    primaryColor: text,
    accentColor: text,
    marqueeText: text,

    trackingEnabled: z.boolean(),
    announcementBarEnabled: z.boolean(),
    codEnabled: z.boolean(),
    bankDepositEnabled: z.boolean(),
    taxEnabled: z.boolean(),
    enableSecondaryNoc: z.boolean(),

    karachiDeliveryFee: amount(),
    outsideKarachiDeliveryFee: amount(),
    freeShippingThreshold: amount(),
    taxRatePercent: amount(100),
    lowStockThreshold: amount(),

    // The normalizers in settings-document.js and settings-custom-pages.js clean and clamp these.
    lightLogoUrl: z.unknown(),
    darkLogoUrl: z.unknown(),
    faviconUrl: z.unknown(),
    faviconSizePx: z.unknown(),
    logoScalePercent: z.unknown(),
    emailLogoScalePercent: z.unknown(),
    invoiceLogoScalePercent: z.unknown(),
    announcementBarMessages: z.array(z.record(z.string(), z.unknown())),
    customPages: z.array(z.record(z.string(), z.unknown())),

    whatsappTemplates: z.record(z.string().max(100), text),
    emailTemplates: z.record(z.string().max(100), emailTemplate),
    navigationMenuItems: z.array(
      z.object({
        label: text.trim().min(1, 'Label is required'),
        url: text.trim().min(1, 'URL is required'),
        openInNewTab: z.boolean().default(false),
        isEnabled: z.boolean().default(true),
        sortOrder: z.number().default(0),
      }),
    ),
    urlRedirects: z.array(
      z.object({
        sourcePath: text.trim().min(1, 'Source path is required'),
        targetPath: text.trim().min(1, 'Target path is required'),
        statusCode: z.union([z.literal(301), z.literal(302)]).default(301),
        isEnabled: z.boolean().default(true),
      }),
    ),
    homepageSectionOrder: z.array(z.string().max(100)),
  })
  .partial();
