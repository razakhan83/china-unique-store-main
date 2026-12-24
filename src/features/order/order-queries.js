import 'server-only';
import { notFound } from 'next/navigation';
import { getAccountOrderFilter } from '@/features/order/order-ownership';
import { escapeRegex } from '@/lib/escapeRegex';
import mongoose from 'mongoose';
import Order from '@/models/Order';
import OrderLog from '@/models/OrderLog';
import Product from '@/models/Product';
import mongooseConnect from '@/lib/mongooseConnect';
import { normalizeEmail } from '@/features/user/user-admin-emails';
import { normalizeVendorSnapshot } from '@/features/vendor/vendor-queries';
import { toCustomerOrderView } from '@/features/order/order-customer-view';
import { resolvePaymentMethod } from '@/features/order/order-payment';
import { DEFAULT_ORDER_STATUS, getOrderStatusQueryValue, getOrderStatusSummaryCounts, normalizeOrderStatus } from '@/features/order/order-status';

export const ORDER_SUMMARY_PROJECTION = [
  'orderId',
  'isDraft',
  'sourceTag',
  'customerName',
  'customerEmail',
  'customerPhone',
  'customerAddress',
  'customerCity',
  'landmark',
  'paymentMethod',
  'paymentStatus',
  'weight',
  'manualCodAmount',
  'itemType',
  'orderQuantity',
  'totalAmount',
  'shippingAmount',
  'discountAmount',
  'taxAmount',
  'taxRatePercent',
  'refundedAmount',
  'refunds',
  'status',
  'notes',
  'courierName',
  'trackingNumber',
  'nocAccountId',
  'nocLabelUrl',
  'courierBookingStatus',
  'nocStatus',
  'nocStatusTime',
  'nocParcelNo',
  'nocThirdPartyNo',
  'nocRemarks',
  'nocLastTrackedAt',
  'nocTrackingEvents',
  'courierBookingDate',
  'courierResponseDetails',
  'items',
  'createdAt',
  'updatedAt',
].join(' ');

export function toOrderSummaryRow(order) {
  return {
    _id: order._id.toString(),
    orderId: order.orderId,
    isDraft: order.isDraft === true,
    sourceTag: order.sourceTag || '',
    customerName: order.customerName,
    customerEmail: order.customerEmail || '',
    customerPhone: order.customerPhone || '',
    customerAddress: order.customerAddress || '',
    customerCity: order.customerCity || '',
    landmark: order.landmark || '',
    paymentMethod: resolvePaymentMethod(order),
    paymentStatus: order.paymentStatus || 'COD',
    weight: Number(order.weight ?? 2),
    manualCodAmount: order.manualCodAmount,
    itemType: order.itemType || 'Mix',
    orderQuantity: Number(order.orderQuantity || 1),
    totalAmount: Number(order.totalAmount || 0),
    shippingAmount: order.shippingAmount != null ? Number(order.shippingAmount) : null,
    discountAmount: order.discountAmount != null ? Number(order.discountAmount) : 0,
    taxAmount: Number(order.taxAmount || 0),
    taxRatePercent: Number(order.taxRatePercent || 0),
    refundedAmount: Number(order.refundedAmount || 0),
    refunds: Array.isArray(order.refunds)
      ? order.refunds.map((r) => ({
          amount: Number(r.amount || 0),
          reason: r.reason || '',
          method: r.method || 'COD Adjustment',
          notes: r.notes || '',
          processedBy: r.processedBy || 'Staff',
          createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : null,
        }))
      : [],
    status: normalizeOrderStatus(order.status),
    notes: order.notes || '',
    courierName: order.courierName || '',
    trackingNumber: order.trackingNumber || '',
    nocAccountId: order.nocAccountId || 'portal_1',
    nocLabelUrl: order.nocLabelUrl || '',
    courierBookingStatus: order.courierBookingStatus || 'none',
    nocStatus: order.nocStatus || '',
    nocStatusTime: order.nocStatusTime || '',
    nocParcelNo: order.nocParcelNo || '',
    nocThirdPartyNo: order.nocThirdPartyNo || '',
    nocRemarks: order.nocRemarks || '',
    nocLastTrackedAt: order.nocLastTrackedAt ? new Date(order.nocLastTrackedAt).toISOString() : null,
    nocTrackingEvents: Array.isArray(order.nocTrackingEvents)
      ? order.nocTrackingEvents.map((e) => ({
          status: e.status || '',
          remarks: e.remarks || '',
          dateTime: e.dateTime || '',
          timestamp: e.timestamp || 0,
        }))
      : [],
    courierBookingDate: order.courierBookingDate ? new Date(order.courierBookingDate).toISOString() : null,
    courierResponseDetails: order.courierResponseDetails || null,
    items: Array.isArray(order.items)
      ? order.items.map((item) => ({
          ...item,
          _id: item._id?.toString(),
          productId: item.productId?.toString() || item.productId,
          sourcingVendors: Array.isArray(item.sourcingVendors)
            ? item.sourcingVendors
                .map((vendor) => normalizeVendorSnapshot(vendor))
                .filter(Boolean)
            : [],
        }))
      : [],
    createdAt: order.createdAt ? new Date(order.createdAt).toISOString() : null,
    updatedAt: order.updatedAt ? new Date(order.updatedAt).toISOString() : null,
  };
}

export async function getAdminOrdersPage({
  search = '',
  status = DEFAULT_ORDER_STATUS,
  paymentFilter = 'all',
  startDate = '',
  endDate = '',
  page = 1,
  limit = 12,
} = {}) {
  await mongooseConnect();

  const safeSearch = String(search || '').trim();
  const safeStatus = normalizeOrderStatus(status || DEFAULT_ORDER_STATUS);
  const safePaymentFilter = String(paymentFilter || 'all').trim().toLowerCase();
  const safeStartDate = String(startDate || '').trim();
  const safeEndDate = String(endDate || '').trim();
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(200, Math.max(1, Number(limit) || 12));

  const query = { isDeleted: { $ne: true } };

  if (safeStatus === 'draft') {
    query.isDraft = true;
  } else if (safeStatus !== 'all') {
    query.isDraft = { $ne: true };
    query.status = getOrderStatusQueryValue(safeStatus);
  }

  // Works on any tab: orders whose bank deposit still has to be checked.
  if (safePaymentFilter === 'bank-pending') {
    query.paymentStatus = 'Pending Bank Verification';
    query.isDraft = { $ne: true };
  }

  if (safeStatus === 'Delivered') {
    if (safePaymentFilter === 'paid') {
      query.paymentStatus = 'Paid';
    } else if (safePaymentFilter === 'pending') {
      query.paymentStatus = { $ne: 'Paid' };
    }
  }

  if (safeSearch) {
    const searchRegex = new RegExp(escapeRegex(safeSearch), 'i');
    query.$or = [
      { orderId: searchRegex },
      { customerName: searchRegex },
      { customerPhone: searchRegex },
    ];
  }

  if (safeStartDate || safeEndDate) {
    query.createdAt = {};
    if (safeStartDate) {
      const start = new Date(safeStartDate);
      start.setHours(0, 0, 0, 0);
      query.createdAt.$gte = start;
    }
    if (safeEndDate) {
      const end = new Date(safeEndDate);
      end.setHours(23, 59, 59, 999);
      query.createdAt.$lte = end;
    }
  }

  const skip = (safePage - 1) * safeLimit;

  const [items, total, statusCounts, draftCount, trashCount, deliveredPaidCount] = await Promise.all([
    Order.find(query)
      .select(ORDER_SUMMARY_PROJECTION)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .lean()
      .then((orders) => orders.map(toOrderSummaryRow)),
    Order.countDocuments(query),
    Order.aggregate([
      {
        $match: {
          isDraft: { $ne: true },
          isDeleted: { $ne: true },
        },
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]),
    Order.countDocuments({ isDraft: true, isDeleted: { $ne: true } }),
    Order.countDocuments({ isDeleted: true }),
    Order.countDocuments({ isDraft: { $ne: true }, isDeleted: { $ne: true }, status: 'Delivered', paymentStatus: 'Paid' }),
  ]);

  const statusCountMap = new Map(
    (Array.isArray(statusCounts) ? statusCounts : []).map((entry) => [String(entry?._id || ''), Number(entry?.count || 0)])
  );
  const summaryCounts = getOrderStatusSummaryCounts(statusCountMap);
  const deliveredTotal = summaryCounts.deliveredCount || 0;
  const deliveredPendingCount = Math.max(0, deliveredTotal - deliveredPaidCount);

  return {
    items,
    total,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.ceil(total / safeLimit),
    hasMore: skip + safeLimit < total,
    searchTerm: safeSearch,
    status: safeStatus,
    paymentFilter: safePaymentFilter,
    startDate: safeStartDate,
    endDate: safeEndDate,
    summary: {
      ...summaryCounts,
      draftCount,
      trashCount,
      deliveredPaidCount,
      deliveredPendingCount,
      allCount: summaryCounts.allCount + draftCount,
    },
  };
}

/** Raw summary rows, newest first, for the orders API. */
export async function getOrderList({ page, limit }) {
  await mongooseConnect();
  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    Order.find({ isDeleted: { $ne: true } })
      .select(ORDER_SUMMARY_PROJECTION)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Order.countDocuments({ isDeleted: { $ne: true } }),
  ]);

  return { orders, total };
}

export async function getAdminTrashOrders() {
  await mongooseConnect();

  const items = await Order.find({ isDeleted: true })
    .sort({ deletedAt: -1 })
    .select('orderId customerName customerPhone totalAmount isDraft deletedAt createdAt')
    .limit(500)
    .lean();

  return items.map((o) => ({
    _id: String(o._id),
    orderId: o.orderId || '',
    customerName: o.customerName || '',
    customerPhone: o.customerPhone || '',
    totalAmount: Number(o.totalAmount || 0),
    isDraft: o.isDraft === true,
    deletedAt: o.deletedAt ? o.deletedAt.toISOString() : null,
    createdAt: o.createdAt ? o.createdAt.toISOString() : null,
  }));
}

export async function getUserOrders(email) {
  if (!email) return [];
  await mongooseConnect();
  
  const normalizedEmail = normalizeEmail(email);

  // A phone number or a typed email is not proof of ownership, so guest orders are never
  // listed here until they are claimed. The rules live in lib/orderOwnership.js.
  const orders = await Order.find({ isDraft: { $ne: true }, ...getAccountOrderFilter(normalizedEmail) })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  return orders.map(toCustomerOrderView);
}

export async function getOrderById(id) {
  await mongooseConnect();
  const order = await Order.findById(String(id || '')).lean();
  if (!order) notFound();

  const productIdentifiers = Array.from(
    new Set(
      (Array.isArray(order.items) ? order.items : [])
        // Lines that saved their vendors at checkout do not need the product.
        .filter((item) => !item?.sourcingVendors?.some(normalizeVendorSnapshot))
        .map((item) => String(item?.productId || '').trim())
        .filter(Boolean)
    )
  );

  let productLookup = new Map();
  if (productIdentifiers.length > 0) {
    const objectIds = productIdentifiers.filter((value) => mongoose.Types.ObjectId.isValid(value));
    const products = await Product.find({
      $or: [
        { slug: { $in: productIdentifiers } },
        ...(objectIds.length > 0 ? [{ _id: { $in: objectIds } }] : []),
      ],
    })
      .select('slug vendors')
      .lean();

    productLookup = new Map();
    products.forEach((product) => {
      const normalizedVendors = Array.isArray(product.vendors)
        ? product.vendors.map(normalizeVendorSnapshot).filter(Boolean)
        : [];

      productLookup.set(product._id.toString(), normalizedVendors);
      if (product.slug) {
        productLookup.set(String(product.slug), normalizedVendors);
      }
    });
  }

  const normalizedOrder = toOrderSummaryRow(order);
  normalizedOrder.items = normalizedOrder.items.map((item) => ({
    ...item,
    sourcingVendors:
      Array.isArray(item.sourcingVendors) && item.sourcingVendors.length > 0
        ? item.sourcingVendors
        : productLookup.get(String(item.productId || '').trim()) || [],
  }));

  return normalizedOrder;
}

/** The full record with internal fields. Pass it through toCustomerOrderView before it reaches a customer. */
export async function getOrderDocument(id) {
  await mongooseConnect();
  return Order.findById(id).lean();
}

export async function getOrderLogs(orderId) {
  await mongooseConnect();
  const normalizedOrderId = mongoose.Types.ObjectId.isValid(String(orderId || ''))
    ? new mongoose.Types.ObjectId(String(orderId))
    : String(orderId || '');

  const logs = await OrderLog.find({ orderId: normalizedOrderId })
    .sort({ createdAt: -1 })
    .lean();
  
  return logs.map(log => ({
    ...log,
    _id: log._id.toString(),
    orderId: log.orderId.toString(),
    createdAt: log.createdAt.toISOString(),
  }));
}

export async function getCustomerOtherOrders(phone, currentOrderId) {
  if (!phone || String(phone).trim().length < 6) return [];
  await mongooseConnect();

  const rawPhone = String(phone).trim();
  const digits = rawPhone.replace(/\D/g, '').slice(-9);
  if (!digits) return [];

  const query = {
    isDeleted: { $ne: true },
    customerPhone: { $regex: digits, $options: 'i' },
  };

  if (currentOrderId && mongoose.Types.ObjectId.isValid(String(currentOrderId))) {
    query._id = { $ne: new mongoose.Types.ObjectId(String(currentOrderId)) };
  }

  const orders = await Order.find(query).sort({ createdAt: -1 }).limit(10).lean();
  return orders.map(toOrderSummaryRow);
}
