'use server';

import { z } from 'zod';

import { getStoreSettings } from '@/features/settings/settings-queries';
import { requireApiAdmin } from '@/features/user/user-guards';
import { actionFailure } from '@/lib/actionFailure';
import mongooseConnect from '@/lib/mongooseConnect';
import { SITE_NAME } from '@/lib/siteSeo';
import Notification from '@/models/Notification';

const markReadSchema = z.union([z.object({ all: z.literal(true) }), z.object({ id: z.string().min(1).max(100) })]);

const testNotificationSchema = z.object({
  channel: z.string().default('email'),
  to: z.string().max(254).default(''),
  subject: z.string().max(500).default(''),
  bodyText: z.string().max(50000).default(''),
});

/**
 * Marks one notification ({ id }) or all of them ({ all: true }) as read.
 * Nothing to invalidate: the notification list lives in SWR, which reloads after this.
 */
export async function markNotificationsReadAction(payload) {
  try {
    const { error } = await requireApiAdmin();
    if (error) return await error.json();

    const parsed = markReadSchema.safeParse(payload);
    if (!parsed.success) return { success: false, error: 'Notification ID is required' };
    const { id, all } = parsed.data;

    await mongooseConnect();

    if (all) {
      await Notification.updateMany({ isRead: false }, { isRead: true });
    } else {
      await Notification.findByIdAndUpdate(id, { isRead: true });
    }

    return { success: true };
  } catch (error) {
    console.error('Mark notifications read error:', error);
    return { success: false, error: 'Failed to update notifications' };
  }
}

export async function sendTestNotificationAction(payload) {
  try {
    const { error } = await requireApiAdmin({ permission: 'manageSettings' });
    if (error) return await error.json();

    const parsed = testNotificationSchema.safeParse(payload);
    if (!parsed.success) return { success: false, error: parsed.error.issues[0].message };
    const { channel, to, subject, bodyText } = parsed.data;

    if (!to.trim()) {
      return {
        success: false,
        error: channel === 'email' ? 'Recipient email is required' : 'Recipient phone number is required',
      };
    }

    const settings = await getStoreSettings();
    const storeName = settings?.storeName || SITE_NAME;

    if (channel === 'email') {
      const apiKey = process.env.RESEND_API_KEY;
      if (!apiKey) {
        return {
          success: true,
          simulated: true,
          message: `[Simulated] Email preview dispatched to ${to} (Subject: "${subject}"). Set RESEND_API_KEY in environment for live inbox delivery.`,
        };
      }

      const { Resend } = await import('resend');
      const resend = new Resend(apiKey);
      const fromEmail = process.env.RESEND_FROM_EMAIL || 'notifications@store.com';

      // Convert line breaks to HTML paragraphs/breaks if plain text
      const htmlBody = bodyText.includes('<') && bodyText.includes('>')
        ? bodyText
        : `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b; line-height: 1.6;">
            <div style="border-bottom: 2px solid #10b981; padding-bottom: 12px; margin-bottom: 20px;">
              <h2 style="margin: 0; color: #064e3b; font-size: 20px;">${storeName}</h2>
              <span style="font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em;">Test Notification Preview</span>
            </div>
            <div style="white-space: pre-wrap; font-size: 14px; color: #334155;">
              ${bodyText.replace(/</g, '&lt;').replace(/>/g, '&gt;')}
            </div>
            <div style="margin-top: 32px; border-top: 1px solid #e2e8f0; padding-top: 16px; font-size: 12px; color: #94a3b8; text-align: center;">
              This is a test notification generated from ${storeName} Admin Panel.
            </div>
          </div>`;

      const result = await resend.emails.send({
        from: `${storeName} <${fromEmail}>`,
        to: [to.trim()],
        subject: subject || `[Test Notification] ${storeName}`,
        html: htmlBody,
      });

      if (result.error) {
        return {
          success: false,
          error: result.error.message || 'Failed to dispatch email via Resend',
        };
      }

      return {
        success: true,
        message: `Live test email successfully dispatched to ${to}! (Resend ID: ${result.data?.id || 'OK'})`,
      };
    }

    if (channel === 'sms') {
      // Pakistani phone formatting
      const cleanPhone = to.replace(/\D/g, '');
      return {
        success: true,
        simulated: true,
        message: `SMS preview payload generated for +${cleanPhone}: "${bodyText}". In production, this routes via SMS Gateway API.`,
      };
    }

    return { success: false, error: 'Unsupported notification channel' };
  } catch (error) {
    return actionFailure(error, 'sendTestNotificationAction failed', 'Could not send the test notification.');
  }
}
