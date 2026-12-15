import { normalizeEmail } from '@/lib/admin';

// Which account an order belongs to.
//
// customerEmail is a contact address. On a guest order it is whatever was typed at
// checkout, so it proves nothing. Guest orders are saved with isGuestOrder: true and
// belong to no account until the customer claims them (see below). Orders placed
// before this flag existed, and orders created by admin, have no flag and keep
// matching by customerEmail.

// httpOnly cookie listing the order IDs placed in this browser.
export const GUEST_ORDERS_COOKIE = 'cu_guest_orders';

export function parseGuestOrderIds(cookieValue) {
  return String(cookieValue || '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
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
