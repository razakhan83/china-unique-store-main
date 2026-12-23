import 'server-only';
import { getResendClient } from '@/lib/email';
import { getEmailInlineAttachments } from '@/lib/emailInlineAssets';
import { generateCustomerOrderDeliveredHtml, getEmailBranding } from '@/features/order/order-email-templates';
import { SITE_NAME } from '@/lib/siteSeo';

// Deliberately not a server action: it emails whatever order it is given, so it must
// only ever be called by server code that has already checked permissions.
export async function sendOrderDeliveredEmail({ order }) {
  try {
    if (!order?.customerEmail) return;
    const emailBranding = { ...(await getEmailBranding()), inlineImages: true };
    const emailFrom = process.env.EMAIL_FROM || `${emailBranding.storeName || SITE_NAME} <onboarding@resend.dev>`;
    const replyTo = emailBranding.supportEmail || undefined;
    const deliveredHtml = generateCustomerOrderDeliveredHtml(order, emailBranding);
    const customerEmailResult = await getResendClient().emails.send({
      from: emailFrom,
      to: order.customerEmail,
      replyTo,
      subject: `Your Order Has Been Delivered! - ${order.orderId}`,
      html: deliveredHtml,
      attachments: getEmailInlineAttachments(deliveredHtml),
      headers: {
        'X-Click-Tracking': 'off',
      },
    });
    // Resend returns failures instead of throwing them.
    if (customerEmailResult.error) console.error(`Failed to send delivered email for ${order.orderId}:`, customerEmailResult.error);
    return customerEmailResult;
  } catch (emailError) {
    console.error(`Failed to send delivered email for ${order?.orderId}:`, emailError);
  }
}
