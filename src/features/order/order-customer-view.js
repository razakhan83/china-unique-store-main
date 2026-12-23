import { normalizeOrderStatus } from '@/features/order/order-status';
import { getPaymentMethodLabel, getPaymentStatusLabel, resolvePaymentMethod } from '@/features/order/order-payment';

// The only shape of an order that may be sent to a customer's browser.
// It is an allow-list on purpose: new fields added to the Order model (vendor
// sourcing, cost prices, courier responses, internal flags) stay server-side
// unless they are added here deliberately.

function toIso(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function toNumberOrNull(value) {
  return value == null ? null : Number(value);
}

function toCustomerOrderItem(item = {}) {
  return {
    _id: item._id ? String(item._id) : '',
    productId: String(item.productId || ''),
    name: String(item.name || ''),
    price: Number(item.price || 0),
    quantity: Number(item.quantity || 1),
    image: String(item.image || ''),
    packLabel: String(item.packLabel || ''),
    isReviewed: item.isReviewed === true,
  };
}

export function toCustomerOrderView(order) {
  if (!order) return null;

  return {
    _id: String(order._id),
    orderId: String(order.orderId || ''),
    secureToken: String(order.secureToken || ''),
    createdAt: toIso(order.createdAt),
    updatedAt: toIso(order.updatedAt),
    status: normalizeOrderStatus(order.status),
    statusHistory: Array.isArray(order.statusHistory)
      ? order.statusHistory.map((entry) => ({
          status: normalizeOrderStatus(entry?.status),
          timestamp: toIso(entry?.timestamp),
        }))
      : [],

    customerName: String(order.customerName || ''),
    customerEmail: String(order.customerEmail || ''),
    customerPhone: String(order.customerPhone || ''),
    customerAddress: String(order.customerAddress || ''),
    customerCity: String(order.customerCity || ''),
    landmark: String(order.landmark || ''),
    notes: String(order.notes || ''),

    items: Array.isArray(order.items) ? order.items.map(toCustomerOrderItem) : [],
    totalAmount: Number(order.totalAmount || 0),
    shippingAmount: toNumberOrNull(order.shippingAmount),
    discountAmount: Number(order.discountAmount || 0),
    taxAmount: Number(order.taxAmount || 0),
    taxRatePercent: Number(order.taxRatePercent || 0),
    couponCode: String(order.couponCode || ''),

    paymentMethod: resolvePaymentMethod(order),
    paymentStatus: String(order.paymentStatus || ''),
    paymentMethodLabel: getPaymentMethodLabel(order),
    paymentStatusLabel: getPaymentStatusLabel(order),

    courierName: String(order.courierName || ''),
    trackingNumber: String(order.trackingNumber || ''),
    nocParcelNo: String(order.nocParcelNo || ''),
    nocThirdPartyNo: String(order.nocThirdPartyNo || ''),
    nocStatus: String(order.nocStatus || ''),
    nocStatusTime: toIso(order.nocStatusTime) || (order.nocStatusTime ? String(order.nocStatusTime) : null),
    nocLabelUrl: String(order.nocLabelUrl || ''),
  };
}
