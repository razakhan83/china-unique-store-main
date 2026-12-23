import { normalizePhone } from '@/features/user/user-admin-emails';
import { SITE_NAME } from '@/lib/siteSeo';

// wa.me only opens a chat for a full international number without "+" or leading zeros.
// Store numbers are often saved the local way (0300 1234567), so Pakistani formats are
// converted to 92XXXXXXXXXX here. Every WhatsApp link must be built through this file.
export function normalizeWhatsappNumber(value) {
  const digits = normalizePhone(value || '').replace(/^00/, '');
  const pakistaniMobile = digits.match(/^(?:92)?0?(3\d{9})$/);
  return pakistaniMobile ? `92${pakistaniMobile[1]}` : digits;
}

export function createWhatsAppUrl(number, message = '') {
  const normalizedNumber = normalizeWhatsappNumber(number);
  if (!normalizedNumber) return '';

  const text = String(message || '').trim();
  return text
    ? `https://wa.me/${normalizedNumber}?text=${encodeURIComponent(text)}`
    : `https://wa.me/${normalizedNumber}`;
}

export function buildProductWhatsAppMessage({ productName, productUrl, storeName = SITE_NAME }) {
  const lines = [
    `Hi ${storeName}, I'm interested in ${productName || 'this product'}.`,
  ];

  if (productUrl) {
    lines.push(productUrl);
  }

  return lines.join('\n');
}

export function buildCartWhatsAppMessage({ items = [], subtotal = 0, storeName = SITE_NAME }) {
  const lines = [`*New Order Inquiry from ${storeName}*`, '', '*Items*'];

  items.forEach((item, index) => {
    const name = item?.Name || item?.name || 'Item';
    const quantity = Math.max(1, Number(item?.quantity || 1));
    const price = Number(item?.discountedPrice ?? item?.Price ?? item?.price ?? 0);
    lines.push(`${index + 1}. ${name} - ${quantity} x Rs. ${price.toLocaleString('en-PK')}`);
  });

  lines.push('', `*Subtotal:* Rs. ${Number(subtotal || 0).toLocaleString('en-PK')}`);
  lines.push('Please confirm availability for these items.');

  return lines.join('\n');
}
