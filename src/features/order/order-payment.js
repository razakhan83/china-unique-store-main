// Single source of truth for how an order is paid and what that means for display.
//
// paymentMethod = how the customer chose to pay at checkout ('cod' | 'bank').
// paymentStatus = where the money stands:
//   'COD'                        cash to be collected on delivery
//   'Pending Bank Verification'  customer chose bank deposit, slip not yet verified
//   'Paid'                       money received (COD remitted or bank deposit verified)
//   'Online'                     legacy value kept for older orders

export const PAYMENT_METHODS = Object.freeze({
  COD: 'cod',
  BANK: 'bank',
});

export const PAYMENT_METHOD_VALUES = Object.freeze([PAYMENT_METHODS.COD, PAYMENT_METHODS.BANK]);

export const PAYMENT_STATUSES = Object.freeze({
  COD: 'COD',
  PENDING_BANK: 'Pending Bank Verification',
  PAID: 'Paid',
  ONLINE: 'Online',
});

export const PAYMENT_STATUS_VALUES = Object.freeze(Object.values(PAYMENT_STATUSES));

export function getInitialPaymentStatus(paymentMethod) {
  return paymentMethod === PAYMENT_METHODS.BANK ? PAYMENT_STATUSES.PENDING_BANK : PAYMENT_STATUSES.COD;
}

// Older orders have no paymentMethod field; infer it from the status they were saved with.
export function resolvePaymentMethod(order) {
  if (order?.paymentMethod === PAYMENT_METHODS.BANK) return PAYMENT_METHODS.BANK;
  if (order?.paymentMethod === PAYMENT_METHODS.COD) return PAYMENT_METHODS.COD;
  if (order?.paymentStatus === PAYMENT_STATUSES.PENDING_BANK) return PAYMENT_METHODS.BANK;
  return PAYMENT_METHODS.COD;
}

export function getPaymentMethodLabel(order) {
  return resolvePaymentMethod(order) === PAYMENT_METHODS.BANK ? 'Bank Deposit' : 'Cash on Delivery';
}

export function getPaymentStatusLabel(order) {
  switch (order?.paymentStatus) {
    case PAYMENT_STATUSES.PAID:
      return 'Paid';
    case PAYMENT_STATUSES.ONLINE:
      return 'Paid online';
    case PAYMENT_STATUSES.PENDING_BANK:
      return 'Awaiting bank payment verification';
    default:
      return resolvePaymentMethod(order) === PAYMENT_METHODS.BANK
        ? 'Awaiting bank payment verification'
        : 'Pay on delivery';
  }
}

export function isOrderPaid(order) {
  return order?.paymentStatus === PAYMENT_STATUSES.PAID || order?.paymentStatus === PAYMENT_STATUSES.ONLINE;
}

/** The customer chose bank deposit and the money is not confirmed yet: do not ship. */
export function isBankPaymentPending(order) {
  return order?.paymentStatus === PAYMENT_STATUSES.PENDING_BANK ||
    (resolvePaymentMethod(order) === PAYMENT_METHODS.BANK && !isOrderPaid(order));
}

export const BANK_PENDING_MESSAGE = 'Bank payment is not verified yet. Mark the payment as received before booking the courier.';

/** Cash the courier must collect. Single rule for booking, sheets and every admin screen. */
export function getCodAmount(order) {
  if (isOrderPaid(order)) return 0;
  if (order?.manualCodAmount != null && order.manualCodAmount !== '') return Number(order.manualCodAmount);
  return Number(order?.totalAmount || 0);
}

