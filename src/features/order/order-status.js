import { BANK_PENDING_MESSAGE, isBankPaymentPending } from './order-payment.js';

export const ORDER_STATUSES = [
  'Order Confirmed',
  'In Process',
  'Packed',
  'Shipped',
  'Out For Delivery',
  'Delivered',
  'Returned',
];

export const DEFAULT_ORDER_STATUS = 'Order Confirmed';
export const DEFAULT_ADMIN_FILTER_STATUS = 'all';

export const LEGACY_ORDER_STATUS_MAP = {
  Pending: 'Order Confirmed',
  Confirmed: 'Order Confirmed',
  Sourcing: 'In Process',
  Packed: 'Packed',
  'Out for Delivery': 'Out For Delivery',
  'Delivery Address Issue': 'Returned',
};

// Manual fulfillment follows the slip workflow. Courier events can arrive out of
// sequence or omit checkpoints, but must never undo a later checkpoint.
export function transitionError(order, next, courier = false) {
  const current = normalizeOrderStatus(order.status);
  if (order.isDeleted) return 'Restore this order first.';
  if (!ORDER_STATUSES.includes(next)) return 'Invalid order status';
  if (current === next && !order.isDraft) return null;
  if (['Shipped', 'Out For Delivery', 'Delivered'].includes(next) && isBankPaymentPending(order)) {
    return BANK_PENDING_MESSAGE;
  }
  const from = ORDER_STATUSES.indexOf(current);
  const to = ORDER_STATUSES.indexOf(next);
  if (next === 'Returned' || current === next || (order.isDraft && next === 'Shipped' && from >= 0 && from < to)) return null;
  if (from < 0 || to < from || (!courier && to !== from + 1)) {
    return `Cannot move ${current} to ${next}.`;
  }
  return null;
}

export function mapNocStatusToStoreLifecycle(rawNocStatus) {
  const s = String(rawNocStatus || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!s) return null;
  // Only explicit confirmations can change financial or terminal state.
  if (/^(paid|paymentdone|paymentreceived|paymentcompleted|codremitted|codpaid|paymentremitted|crdone|cashcollected)$/.test(s)) {
    return { status: 'Delivered', paymentStatus: 'Paid' };
  }
  if (/^(delivered|parceldelivered|successfullydelivered|deliveredsuccessfully|shipmentdelivered)$/.test(s)) {
    return { status: 'Delivered' };
  }
  if (/^(undelivered)?(ret|return|returned|returntosender|returntoorigin|returnedtosender|refused|cancelled|canceled|rto|rts|damaged|rejected|consigneerefused)$/.test(s)) {
    return { status: 'Returned' };
  }
  if (/^(intransit|outfordelivery|dispatched|onroute|enroute|runsheet|withrider|reachedatdestination|arrivedatdestination|underdelivery|athub)$/.test(s)) {
    return { status: 'Out For Delivery' };
  }
  if (/^(booked|parcelbooked|booking|receivedatoffice|manifested|pickup|pickedup)$/.test(s)) return { status: 'Shipped' };
  return null;
}

export function courierTransition(order, rawStatus) {
  const change = mapNocStatusToStoreLifecycle(rawStatus);
  if (!change || isBankPaymentPending(order) || transitionError(order, change.status, true)) return null;
  return change;
}

/**
 * Maps raw courier checkpoint to clean, customer-friendly status and description.
 * Decouples intermediate courier milestones (Hub, In Transit, Destination, Out for Delivery)
 * into distinct, user-friendly stages.
 * Fully case-insensitive, space-agnostic, and punctuation-proof (e.g. INTRANSIT, REACHEDATDESTINATION).
 */
export function mapCourierEventForCustomer(rawStatus, rawRemarks = '') {
  const s = String(rawStatus || '').trim().toLowerCase();
  const compact = s.replace(/[^a-z0-9]/g, '');
  const rem = String(rawRemarks || '').trim();

  // 1. Delivered
  const lifecycle = mapNocStatusToStoreLifecycle(rawStatus);
  if (lifecycle?.status === 'Returned') {
    return { title: 'Returned', description: 'Shipment returning to store.' };
  }
  if (lifecycle?.status === 'Delivered') {
    return {
      title: 'Delivered',
      description: 'Parcel has been successfully delivered.',
    };
  }

  // 2. Delivery Attempt Failed / Consignee unavailable / Rescheduled
  if (
    compact.includes('attempt') ||
    compact.includes('fail') ||
    compact.includes('undeliver') ||
    compact.includes('reschedule') ||
    compact.includes('unavailable') ||
    compact.includes('notavailable') ||
    compact.includes('notreach')
  ) {
    return {
      title: 'Delivery Rescheduled',
      description: 'Courier could not reach you; next attempt scheduled.',
    };
  }

  // 3. Returned / Refused / Cancelled / RTO
  if (
    compact.includes('return') ||
    compact.includes('refus') ||
    compact.includes('rto') ||
    compact.includes('rts') ||
    compact.includes('damage') ||
    compact.includes('reject') ||
    compact.includes('cancel')
  ) {
    return {
      title: 'Returned',
      description: 'Shipment returning to store.',
    };
  }

  // 4. Out For Delivery (with rider / on runsheet)
  if (
    compact.includes('outfordeliver') ||
    compact.includes('withrider') ||
    compact.includes('rider') ||
    compact.includes('runsheet') ||
    compact.includes('underdeliver') ||
    compact.includes('courierdeliver') ||
    (compact.includes('out') && compact.includes('deliver'))
  ) {
    return {
      title: 'Out for Delivery',
      description: 'Rider is on the way to deliver your parcel today.',
    };
  }

  // 5. REACHED AT DESTINATION (Arrived in Destination City / Local station)
  if (
    compact.includes('reachedatdestination') ||
    compact.includes('arrivedatdestination') ||
    compact.includes('arrivalatdestination') ||
    compact.includes('reacheddestination') ||
    compact.includes('arriveddestination') ||
    compact.includes('destinationhub') ||
    compact.includes('destinationoffice') ||
    compact.includes('destinationfacility') ||
    compact.includes('destinationstation') ||
    compact.includes('destinationcity') ||
    compact.includes('arrivedin') ||
    (compact.includes('destination') &&
      (compact.includes('reach') ||
        compact.includes('arriv') ||
        compact.includes('hub') ||
        compact.includes('station') ||
        compact.includes('office') ||
        compact.includes('facility') ||
        compact.includes('city') ||
        compact.includes('at')))
  ) {
    return {
      title: 'Arrived in Your City',
      description: 'Package has reached your local delivery station.',
    };
  }

  // 6. INTRANSIT / In Transit / On the Way
  if (
    compact.includes('intransit') ||
    compact.includes('transit') ||
    compact.includes('enroute') ||
    compact.includes('linehaul') ||
    compact.includes('ontheway') ||
    compact.includes('onroute') ||
    s.includes('in transit') ||
    s.includes('dispatched')
  ) {
    return {
      title: 'On the Way',
      description: 'Package is moving towards your destination city.',
    };
  }

  // 7. Received At Office / Processing at Hub
  if (
    compact.includes('receivedatoffice') ||
    compact.includes('receivedat') ||
    compact.includes('originhub') ||
    compact.includes('pickupdone') ||
    compact.includes('pickedup') ||
    compact.includes('facility') ||
    compact.includes('office') ||
    compact.includes('sorting') ||
    s.includes('received at')
  ) {
    return {
      title: 'Processing at Hub',
      description: 'Package received at origin sorting facility.',
    };
  }

  // 8. Parcel Booked / Order Shipped
  if (
    compact.includes('parcelbooked') ||
    compact.includes('booked') ||
    compact.includes('booking') ||
    compact.includes('manifest') ||
    (compact.includes('shipped') && !compact.includes('return')) ||
    compact.includes('ordershipped')
  ) {
    return {
      title: 'Order Shipped',
      description: 'Parcel has been handed over to courier partner.',
    };
  }

  // 9. Order Placed
  if (
    compact.includes('orderplaced') ||
    compact.includes('orderconfirmed') ||
    compact.includes('ordercreated') ||
    compact.includes('orderreceived') ||
    s.includes('order placed') ||
    s.includes('order confirmed')
  ) {
    return {
      title: 'Order Placed',
      description: 'Order received & confirmed.',
    };
  }

  return {
    title: rawStatus || 'Order Update',
    description: rem || 'Package is being processed by courier.',
  };
}

export function normalizeOrderStatus(status) {
  const rawStatus = String(status || '').trim();
  if (!rawStatus) return DEFAULT_ORDER_STATUS;
  if (rawStatus === 'all' || rawStatus === 'draft' || rawStatus === 'trash') return rawStatus;
  if (ORDER_STATUSES.includes(rawStatus)) return rawStatus;
  return LEGACY_ORDER_STATUS_MAP[rawStatus] || rawStatus;
}

export function isValidOrderStatus(status) {
  return ORDER_STATUSES.includes(normalizeOrderStatus(status));
}

export function getOrderStatusQueryValue(status) {
  const normalizedStatus = normalizeOrderStatus(status);

  switch (normalizedStatus) {
    case 'Order Confirmed':
      return { $in: ['Order Confirmed', 'Confirmed', 'Pending'] };
    case 'In Process':
      return { $in: ['In Process', 'Sourcing'] };
    case 'Packed':
      return { $in: ['Packed'] };
    case 'Out For Delivery':
      return { $in: ['Out For Delivery', 'Out for Delivery'] };
    case 'Returned':
      return { $in: ['Returned', 'Delivery Address Issue'] };
    default:
      return normalizedStatus;
  }
}

export function getOrderStatusSummaryCounts(statusCountMap) {
  const getCount = (keys) =>
    keys.reduce((total, key) => total + Number(statusCountMap.get(key) || 0), 0);

  const counts = {
    orderConfirmedCount: getCount(['Order Confirmed', 'Confirmed', 'Pending']),
    inProcessCount: getCount(['In Process', 'Sourcing']),
    packedCount: getCount(['Packed']),
    shippedCount: getCount(['Shipped']),
    outForDeliveryCount: getCount(['Out For Delivery', 'Out for Delivery']),
    deliveredCount: getCount(['Delivered']),
    returnedCount: getCount(['Returned', 'Delivery Address Issue']),
  };

  return {
    ...counts,
    allCount:
      counts.orderConfirmedCount +
      counts.inProcessCount +
      counts.packedCount +
      counts.shippedCount +
      counts.outForDeliveryCount +
      counts.deliveredCount +
      counts.returnedCount,
  };
}

export function getStatusBadgeClass(status, isDraft = false) {
  if (isDraft) {
    return 'border-border bg-muted text-muted-foreground';
  }
  const normalizedStatus = normalizeOrderStatus(status).toLowerCase();

  if (normalizedStatus === 'order confirmed') {
    return 'border-info/20 bg-info/10 text-info';
  }

  if (normalizedStatus === 'delivered') {
    return 'border-success/20 bg-success/10 text-success';
  }

  if (
    normalizedStatus.includes('issue') ||
    normalizedStatus.includes('return')
  ) {
    return 'border-destructive/20 bg-destructive/10 text-destructive';
  }

  if (
    normalizedStatus === 'in process' ||
    normalizedStatus === 'packed' ||
    normalizedStatus === 'shipped' ||
    normalizedStatus === 'out for delivery'
  ) {
    return 'border-warning/40 bg-warning/20 text-warning-foreground';
  }

  return 'border-border bg-muted text-foreground';
}

/** Badge variant for shoppers. Every step on the way is plain news, so only the end states change color. */
export function getCustomerStatusVariant(status) {
  const normalizedStatus = normalizeOrderStatus(status);
  if (normalizedStatus === 'Delivered') return 'success';
  if (normalizedStatus === 'Returned' || normalizedStatus === 'Cancelled') return 'destructive';
  return 'info';
}

export function getOrderOriginInfo(order) {
  const isAdmin = 
    order?.orderType === 'Admin' ||
    Boolean(order?.isDraft) ||
    Boolean(order?.sourceTag && String(order.sourceTag).trim() !== '') ||
    Boolean(order?.invoiceId || order?.invoiceNumber) ||
    (order?.manualCodAmount !== undefined && order?.manualCodAmount !== null && order?.manualCodAmount !== '') ||
    Boolean(order?.itemType && order?.itemType !== 'Mix');

  const isOnline = !isAdmin && (order?.orderType === 'Online' || !order?.orderType);
  const tag = order?.sourceTag || '';

  return {
    isOnline,
    isAdmin,
    label: isOnline ? 'Online (Website)' : (tag ? `Admin (${tag})` : 'Created by Admin'),
    shortLabel: isOnline ? 'Online' : (tag || 'Admin'),
    tooltip: isOnline 
      ? 'Online Order (Placed by customer on website)' 
      : `Created by Admin${tag ? ` • Channel: ${tag}` : ' (Manual / Draft)'}`,
    badgeClass: isOnline 
      ? 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300' 
      : 'border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-800 dark:bg-purple-950/60 dark:text-purple-300',
    iconClass: 'text-foreground shrink-0 select-none',
  };
}

