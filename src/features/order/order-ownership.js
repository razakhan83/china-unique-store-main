import { normalizeEmail } from '@/features/user/user-admin-emails';
import { createHmac, timingSafeEqual } from 'node:crypto';

// Which account an order belongs to.
//
// customerEmail is a contact address. On a guest order it is whatever was typed at
// checkout, so it proves nothing. Guest orders are saved with isGuestOrder: true and
// belong to no account until the customer claims them (see below). Orders placed
// before this flag existed, and orders created by admin, have no flag and keep
// matching by customerEmail.

// httpOnly cookie listing the order IDs placed in this browser.
export const GUEST_ORDERS_COOKIE = 'cu_guest_orders';
export const GUEST_COOKIE_MAX_AGE = 30 * 24 * 60 * 60;

function signClaims(payload) {
  return createHmac('sha256', process.env.NEXTAUTH_SECRET)
    .update(`guest-orders:v1:${payload}`)
    .digest('base64url');
}

export function encodeGuestOrderIds(ids) {
  const payload = Buffer.from(JSON.stringify({
    ids: ids.slice(-20),
    expires: Date.now() + GUEST_COOKIE_MAX_AGE * 1000,
  })).toString('base64url');
  return `${payload}.${signClaims(payload)}`;
}

export function parseGuestOrderIds(cookieValue) {
  if (!process.env.NEXTAUTH_SECRET || !cookieValue) return [];
  const [payload, signature, ...extra] = cookieValue.split('.');
  if (!payload || !signature || extra.length) return [];
  const expected = Buffer.from(signClaims(payload));
  const supplied = Buffer.from(signature);
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return [];
  try {
    const { ids, expires } = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return expires > Date.now() && Array.isArray(ids) && ids.every(id => typeof id === 'string') ? ids : [];
  } catch {
    return [];
  }
}

/** MongoDB filter for the orders that belong to a signed-in account. */
export function getAccountOrderFilter(email) {
  const accountEmail = normalizeEmail(email);
  if (!accountEmail) throw new Error('An account email is required to look up orders.');
  return { customerEmail: accountEmail, isGuestOrder: { $ne: true } };
}

/** Same rule as getAccountOrderFilter, for an order that is already loaded. */
export function isOrderOwnedByAccount(order, email) {
  const accountEmail = normalizeEmail(email);
  if (!order || !accountEmail || order.isGuestOrder === true) return false;
  return normalizeEmail(order.customerEmail) === accountEmail;
}

/**
 * Guest orders that join an account when the customer signs in: placed in this
 * browser AND with the same email the sign-in provider has just verified.
 */
export function getSignInClaimFilter(email, orderIds = []) {
  return {
    orderId: { $in: orderIds },
    isGuestOrder: true,
    customerEmail: normalizeEmail(email),
  };
}

/**
 * Guest orders a signed-in customer can link by hand: placed in this browser AND
 * with the phone number they entered. Covers a different or missing email.
 */
export function getPhoneClaimFilter(phoneRegex, orderIds = []) {
  return {
    orderId: { $in: orderIds },
    customerPhone: { $regex: phoneRegex },
    $or: [{ isGuestOrder: true }, { customerEmail: null }],
  };
}
