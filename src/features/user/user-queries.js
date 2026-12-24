import 'server-only';
import { notFound } from 'next/navigation';
import { escapeRegex } from '@/lib/escapeRegex';
import mongoose from 'mongoose';
import Order from '@/models/Order';
import Settings from '@/models/Settings';
import User from '@/models/User';
import mongooseConnect from '@/lib/mongooseConnect';
import { normalizeEmail } from '@/features/user/user-admin-emails';
import { toOrderSummaryRow } from '@/features/order/order-queries';
import { normalizeOrderStatus } from '@/features/order/order-status';

/** The saved contact and delivery details of one shopper, or null. */
export async function getUserProfile(email) {
  await mongooseConnect();
  const user = await User.findOne({ email }).select('name email phone city address landmark').lean();
  if (!user) return null;

  return {
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    city: user.city || '',
    address: user.address || '',
    landmark: user.landmark || '',
  };
}

/** The newest registered accounts, for the admin users API. */
export async function getRecentUsers() {
  await mongooseConnect();
  const users = await User.find({})
    .select('name email image createdAt disabled forceLogoutAt')
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  return users.map((user) => ({ ...user, _id: user._id.toString() }));
}

/** Every order of one customer, found by account ID, email or phone. */
export async function getCustomerOrders(customerId) {
  await mongooseConnect();

  const matchConditions = [{ customerEmail: customerId }, { customerPhone: customerId }];
  if (/^[0-9a-fA-F]{24}$/.test(customerId)) {
    matchConditions.push({ userId: customerId });
    const user = await User.findById(customerId).lean();
    if (user?.email) matchConditions.push({ customerEmail: user.email });
    if (user?.phone) matchConditions.push({ customerPhone: user.phone });
  }

  const orders = await Order.find({
    isDeleted: { $ne: true },
    $or: matchConditions,
  }).sort({ createdAt: -1 }).lean();

  return orders.map((order) => ({
    ...order,
    _id: order._id.toString(),
    orderId: order.orderId,
    status: normalizeOrderStatus(order.status),
    paymentStatus: order.paymentStatus || 'COD',
    totalAmount: Number(order.totalAmount || 0),
    orderQuantity: Number(order.orderQuantity || 1),
    createdAt: order.createdAt ? new Date(order.createdAt).toISOString() : null,
  }));
}

function buildCustomerAggregationPipeline({ search = '', skip = 0, limit = 12 } = {}) {
  const safeSearch = String(search || '').trim();
  const searchRegex = safeSearch ? new RegExp(escapeRegex(safeSearch), 'i') : null;

  const matchConditions = {
    isDeleted: { $ne: true },
    isDraft: { $ne: true },
  };

  if (searchRegex) {
    matchConditions.$or = [
      { customerName: searchRegex },
      { customerEmail: searchRegex },
      { customerPhone: searchRegex },
      { customerCity: searchRegex },
      { customerAddress: searchRegex },
      { orderId: searchRegex },
    ];
  }

  const pipeline = [
    { $match: matchConditions },
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: {
          $cond: [
            { $ne: [{ $ifNull: ['$customerEmail', ''] }, ''] },
            { $ifNull: ['$customerEmail', ''] },
            {
              $cond: [
                { $ne: [{ $ifNull: ['$customerPhone', ''] }, ''] },
                { $ifNull: ['$customerPhone', ''] },
                { $toString: '$_id' },
              ],
            },
          ],
        },
        name: { $first: '$customerName' },
        email: { $first: { $ifNull: ['$customerEmail', ''] } },
        phone: { $first: '$customerPhone' },
        city: { $first: '$customerCity' },
        address: { $first: '$customerAddress' },
        landmark: { $first: '$landmark' },
        lastOrderAt: { $max: '$createdAt' },
        firstOrderAt: { $min: '$createdAt' },
        ordersCount: { $sum: 1 },
        totalSpent: { $sum: '$totalAmount' },
      },
    },
    { $sort: { lastOrderAt: -1 } },
    {
      $facet: {
        items: [
          { $skip: skip },
          { $limit: limit },
        ],
        totalCount: [{ $count: 'count' }],
        summary: [
          {
            $group: {
              _id: null,
              totalCustomers: { $sum: 1 },
              withEmail: {
                $sum: {
                  $cond: [{ $ne: ['$email', ''] }, 1, 0],
                },
              },
              withPhone: {
                $sum: {
                  $cond: [{ $ne: ['$phone', ''] }, 1, 0],
                },
              },
              withAddress: {
                $sum: {
                  $cond: [{ $ne: ['$address', ''] }, 1, 0],
                },
              },
            },
          },
        ],
      },
    },
  ];

  return pipeline;
}

/** Extra admin emails and staff roles, for the access settings pages. */
export async function getAdminAccess() {
  await mongooseConnect();
  const settings = await Settings.findOne({ singletonKey: 'site-settings' }).select('adminEmails staffMembers').lean();

  return {
    dynamicAdmins: (settings?.adminEmails || []).map(normalizeEmail).filter(Boolean),
    staffMembers: (settings?.staffMembers || []).map((member) => ({
      _id: String(member._id),
      name: member.name || '',
      email: member.email,
      role: member.role,
      permissions: { ...member.permissions },
      status: member.status,
    })),
  };
}

export async function getAdminUsersPage({
  search = '',
  status = 'all',
  type = 'registered',
  page = 1,
  limit = 12,
} = {}) {
  await mongooseConnect();

  const safeSearch = String(search || '').trim();
  const safeStatus = String(status || 'all').trim() || 'all';
  const safeType = String(type || 'registered').trim() || 'registered';
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.max(1, Number(limit) || 12);
  const skip = (safePage - 1) * safeLimit;

  if (safeType === 'customers') {
    const [result] = await Order.aggregate(
      buildCustomerAggregationPipeline({
        search: safeSearch,
        skip,
        limit: safeLimit,
      }),
    );

    const items = Array.isArray(result?.items) ? result.items : [];
    const total = Number(result?.totalCount?.[0]?.count || 0);
    const summary = result?.summary?.[0] || {};

    return {
      items: items.map((customer) => ({
        ...customer,
        _id: String(customer._id || ''),
        email: customer.email || '',
        phone: customer.phone || '',
        city: customer.city || '',
        address: customer.address || '',
        landmark: customer.landmark || '',
        ordersCount: Number(customer.ordersCount || 0),
        totalSpent: Number(customer.totalSpent || 0),
        createdAt: customer.firstOrderAt?.toISOString?.() || null,
        updatedAt: customer.lastOrderAt?.toISOString?.() || null,
        customerType: 'customer',
      })),
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
      hasMore: skip + safeLimit < total,
      searchTerm: safeSearch,
      status: 'all',
      type: safeType,
      summary: {
        totalUsers: Number(summary.totalCustomers || 0),
        activeUsers: Number(summary.withPhone || 0),
        disabledUsers: Math.max(0, Number(summary.totalCustomers || 0) - Number(summary.withPhone || 0)),
        withEmail: Number(summary.withEmail || 0),
        withAddress: Number(summary.withAddress || 0),
      },
    };
  }

  const query = {};

  if (safeStatus === 'active') query.disabled = { $ne: true };
  if (safeStatus === 'disabled') query.disabled = true;

  if (safeSearch) {
    const searchRegex = new RegExp(escapeRegex(safeSearch), 'i');
    query.$or = [{ name: searchRegex }, { email: searchRegex }];
  }

  const [items, total, totalUsers, disabledUsers] = await Promise.all([
    User.find(query).sort({ createdAt: -1 }).skip(skip).limit(safeLimit).lean(),
    User.countDocuments(query),
    User.countDocuments(),
    User.countDocuments({ disabled: true }),
  ]);

  const emails = items.map((u) => u.email).filter(Boolean);
  const phones = items.map((u) => u.phone).filter(Boolean);
  const userIds = items.map((u) => u._id.toString());

  const orderStats = (emails.length > 0 || phones.length > 0 || userIds.length > 0)
    ? await Order.aggregate([
        {
          $match: {
            isDeleted: { $ne: true },
            isDraft: { $ne: true },
            $or: [
              ...(emails.length > 0 ? [{ customerEmail: { $in: emails } }] : []),
              ...(phones.length > 0 ? [{ customerPhone: { $in: phones } }] : []),
              { userId: { $in: userIds } },
            ],
          },
        },
        {
          $group: {
            _id: {
              $cond: [
                { $ne: [{ $ifNull: ['$customerEmail', ''] }, ''] },
                '$customerEmail',
                { $ifNull: ['$customerPhone', { $toString: '$userId' }] },
              ],
            },
            ordersCount: { $sum: 1 },
            totalSpent: { $sum: '$totalAmount' },
          },
        },
      ])
    : [];

  const statsMap = new Map();
  orderStats.forEach((s) => {
    if (s._id) statsMap.set(String(s._id).toLowerCase(), s);
  });

  return {
    items: items.map((user) => {
      const emailKey = user.email ? String(user.email).toLowerCase() : '';
      const phoneKey = user.phone ? String(user.phone).toLowerCase() : '';
      const stat = statsMap.get(emailKey) || statsMap.get(phoneKey) || statsMap.get(user._id.toString());
      return {
        ...user,
        _id: user._id.toString(),
        ordersCount: Number(stat?.ordersCount || 0),
        totalSpent: Number(stat?.totalSpent || 0),
        createdAt: user.createdAt?.toISOString(),
        updatedAt: user.updatedAt?.toISOString(),
      };
    }),
    total,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.ceil(total / safeLimit),
    hasMore: skip + safeLimit < total,
    searchTerm: safeSearch,
    status: safeStatus,
    type: safeType,
    summary: {
      totalUsers,
      disabledUsers,
      activeUsers: Math.max(0, totalUsers - disabledUsers),
    },
  };
}

/** One customer with all their orders. Shows the 404 page when there is no such customer. */
export async function getCustomerDetail(idOrPhoneOrEmail) {
  await mongooseConnect();
  const rawId = decodeURIComponent(String(idOrPhoneOrEmail || '').trim());
  if (!rawId) notFound();

  const matchConditions = [
    { customerEmail: rawId },
    { customerPhone: rawId },
  ];

  let userRecord = null;
  if (mongoose.Types.ObjectId.isValid(rawId)) {
    matchConditions.push({ userId: new mongoose.Types.ObjectId(rawId) });
    matchConditions.push({ _id: new mongoose.Types.ObjectId(rawId) });
    userRecord = await User.findById(rawId).lean();
    if (userRecord) {
      if (userRecord.email) matchConditions.push({ customerEmail: userRecord.email });
      if (userRecord.phone) matchConditions.push({ customerPhone: userRecord.phone });
    }
  }

  const orders = await Order.find({
    isDeleted: { $ne: true },
    $or: matchConditions,
  }).sort({ createdAt: -1 }).lean();

  if (orders.length === 0 && !userRecord) {
    notFound();
  }

  const firstOrder = orders[orders.length - 1];
  const lastOrder = orders[0];
  const totalSpent = orders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
  const totalOrders = orders.length;
  const avgOrderValue = totalOrders > 0 ? Math.round(totalSpent / totalOrders) : 0;

  const customerName = userRecord?.name || lastOrder?.customerName || 'Customer';
  const customerEmail = userRecord?.email || lastOrder?.customerEmail || '';
  const customerPhone = userRecord?.phone || lastOrder?.customerPhone || '';
  const customerAddress = lastOrder?.customerAddress || '';
  const customerCity = lastOrder?.customerCity || '';

  return {
    id: rawId,
    name: customerName,
    email: customerEmail,
    phone: customerPhone,
    address: customerAddress,
    city: customerCity,
    isRegisteredUser: Boolean(userRecord),
    registeredAt: userRecord?.createdAt ? new Date(userRecord.createdAt).toISOString() : null,
    totalSpent,
    totalOrders,
    avgOrderValue,
    firstOrderDate: firstOrder?.createdAt ? new Date(firstOrder.createdAt).toISOString() : null,
    lastOrderDate: lastOrder?.createdAt ? new Date(lastOrder.createdAt).toISOString() : null,
    orders: orders.map(toOrderSummaryRow),
  };
}
