import 'server-only';
import { dashboardTags } from '@/features/dashboard/dashboard-cache';
import { cache } from 'react';
import { cacheLife, cacheTag } from 'next/cache';
import Order from '@/models/Order';
import Product from '@/models/Product';
import Review from '@/models/Review';
import mongooseConnect from '@/lib/mongooseConnect';
import { DEFAULT_ORDER_STATUS, getOrderStatusQueryValue, normalizeOrderStatus } from '@/features/order/order-status';
import { toOrderSummaryRow } from '@/features/order/order-queries';
import { getSettingsRaw } from '@/features/settings/settings-queries';

export async function getAdminDashboardData() {
  'use cache';
  cacheLife('adminDashboard');
  cacheTag(dashboardTags.all);

  await mongooseConnect();

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startOfTomorrow = new Date(startOfToday);
  startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);

  const loadLowStock = async () => {
    const threshold = Number((await getSettingsRaw())?.lowStockThreshold ?? 5);
    const products = await Product.find({ stockQuantity: { $lte: threshold }, showOnStore: true })
      .select('Name stockQuantity StockStatus Images Price slug')
      .sort({ stockQuantity: 1 })
      .limit(8)
      .lean();
    return { threshold, products };
  };

  const activeOrderFilter = { isDeleted: false, isDraft: false };
  const confirmedStatuses = ['Order Confirmed', 'Confirmed', 'Pending'];
  const outForDeliveryStatuses = ['Out For Delivery', 'Out for Delivery'];

  const [
    draftOrders,
    statusTotalsAgg,
    customersAgg,
    recentOrders,
    dailyConfirmedOrders,
    topProductsAgg,
    topCustomersAgg,
    productCountsAgg,
    topVendorsAgg,
    recentReviewsAgg,
    lowStock,
  ] = await Promise.all([
    Order.countDocuments({ isDeleted: false, isDraft: true }),
    Order.aggregate([
      { $match: activeOrderFilter },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          revenue: { $sum: '$totalAmount' },
        },
      },
    ]),
    Order.aggregate([
      { $match: activeOrderFilter },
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
        },
      },
      { $count: 'count' },
    ]),
    Order.find(activeOrderFilter).sort({ createdAt: -1 }).limit(5).lean(),
    Order.countDocuments({
      ...activeOrderFilter,
      status: { $in: confirmedStatuses },
      createdAt: { $gte: startOfToday, $lt: startOfTomorrow },
    }),
    Order.aggregate([
      { $match: activeOrderFilter },
      { $unwind: '$items' },
      {
        $match: {
          'items.productId': { $ne: 'unknown-default' },
          'items.name': { $ne: 'Unknown item' },
        },
      },
      {
        $group: {
          _id: '$items.productId',
          name: { $first: '$items.name' },
          image: { $first: '$items.image' },
          totalSold: { $sum: '$items.quantity' },
        },
      },
      { $sort: { totalSold: -1 } },
      { $limit: 5 },
    ]),
    Order.aggregate([
      { $match: activeOrderFilter },
      {
        $group: {
          _id: {
            $cond: [
              { $ne: [{ $ifNull: ['$customerPhone', ''] }, ''] },
              { $ifNull: ['$customerPhone', ''] },
              {
                $cond: [
                  { $ne: [{ $ifNull: ['$customerEmail', ''] }, ''] },
                  { $ifNull: ['$customerEmail', ''] },
                  { $toString: '$_id' },
                ],
              },
            ],
          },
          name: { $first: '$customerName' },
          phone: { $first: '$customerPhone' },
          email: { $first: '$customerEmail' },
          totalSpent: { $sum: '$totalAmount' },
          ordersCount: { $sum: 1 },
        },
      },
      { $sort: { totalSpent: -1 } },
      { $limit: 5 },
    ]),
    Product.aggregate([
      {
        $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          liveProducts: {
            $sum: {
              $cond: [{ $eq: ['$showOnStore', true] }, 1, 0],
            },
          },
        },
      },
    ]),
    Product.aggregate([
      { $match: { showOnStore: true, vendors: { $exists: true, $ne: [] } } },
      { $unwind: '$vendors' },
      {
        $group: {
          _id: {
            vendorId: '$vendors.vendorId',
            name: '$vendors.name',
            shopNumber: '$vendors.shopNumber',
          },
          totalLiveItems: { $sum: 1 },
        },
      },
      { $sort: { totalLiveItems: -1, '_id.name': 1 } },
      { $limit: 5 },
    ]),
    Review.find().sort({ createdAt: -1 }).limit(5).populate('productId', 'Name images').lean(),
    loadLowStock(),
  ]);

  let totalOrders = 0;
  let totalRevenue = 0;
  let confirmedOrders = 0;
  let shippedOrders = 0;
  let outForDeliveryOrders = 0;
  for (const row of statusTotalsAgg) {
    const count = Number(row?.count || 0);
    totalOrders += count;
    totalRevenue += Number(row?.revenue || 0);
    if (confirmedStatuses.includes(row?._id)) confirmedOrders += count;
    else if (row?._id === 'Shipped') shippedOrders += count;
    else if (outForDeliveryStatuses.includes(row?._id)) outForDeliveryOrders += count;
  }

  const productCounts = productCountsAgg?.[0] || {};
  const { threshold: lowStockThreshold, products: lowStockProductsAgg } = lowStock;

  return {
    summary: {
      totalOrders,
      pendingOrders: confirmedOrders,
      totalProducts: Number(productCounts.totalProducts || 0),
      liveProducts: Number(productCounts.liveProducts || 0),
      totalRevenue,
      totalCustomers: Number(customersAgg?.[0]?.count || 0),
      dailyConfirmedOrders: Number(dailyConfirmedOrders || 0),
      draftOrders: Number(draftOrders || 0),
      confirmedOrders,
      shippedOrders,
      outForDeliveryOrders,
      lowStockCount: lowStockProductsAgg.length,
    },
    recentOrders: recentOrders.map(toOrderSummaryRow),
    topProducts: Array.isArray(topProductsAgg) ? topProductsAgg : [],
    topVendors: (Array.isArray(topVendorsAgg) ? topVendorsAgg : []).map((entry) => ({
      vendorId: entry?._id?.vendorId?.toString?.() || '',
      name: String(entry?._id?.name || '').trim(),
      shopNumber: String(entry?._id?.shopNumber || '').trim(),
      totalLiveItems: Number(entry?.totalLiveItems || 0),
    })).filter((entry) => entry.name),
    topCustomers: Array.isArray(topCustomersAgg) ? topCustomersAgg : [],
    lowStockThreshold,
    lowStockProducts: lowStockProductsAgg.map((p) => ({
      _id: p._id.toString(),
      name: p.Name,
      slug: p.slug,
      price: Number(p.Price || 0),
      stockQuantity: Number(p.stockQuantity || 0),
      stockStatus: p.StockStatus || 'Out of Stock',
      image: p.Images?.[0]?.url || '',
    })),
    recentReviews: (recentReviewsAgg || []).map(r => ({
      _id: r._id?.toString(),
      rating: r.rating,
      comment: r.comment,
      userName: r.userName,
      createdAt: r.createdAt?.toISOString(),
      productName: r.productId?.Name || 'Unknown Product',
      productImage: r.productId?.images?.[0] || null,
      productId: r.productId?._id?.toString() || null,
    })),
  };
}

const EMPTY_SUMMARY = {
  totalOrders: 0,
  pendingOrders: 0,
  totalProducts: 0,
  liveProducts: 0,
  totalRevenue: 0,
  totalCustomers: 0,
  dailyConfirmedOrders: 0,
  draftOrders: 0,
  confirmedOrders: 0,
  shippedOrders: 0,
  outForDeliveryOrders: 0,
};

/** The dashboard numbers for every panel of the page. Empty, with `hasError`, when they could not be read. */
export const getDashboardOverview = cache(async () => {
  try {
    return await getAdminDashboardData();
  } catch (error) {
    console.error('[admin/dashboard] failed to load dashboard summary', error);
    return {
      summary: EMPTY_SUMMARY,
      recentOrders: [],
      topVendors: [],
      topProducts: [],
      topCustomers: [],
      recentReviews: [],
      lowStockProducts: [],
      lowStockThreshold: 5,
      hasError: true,
    };
  }
});

export async function getAdminChartData(period = 'monthly') {
  await mongooseConnect();

  const now = new Date();
  now.setHours(23, 59, 59, 999);

  const safePeriod = ['weekly', 'monthly', 'yearly'].includes(String(period)) ? String(period) : 'monthly';
  const startDate = new Date(now);
  const labels = [];
  let groupByFormat = '%Y-%m-%d';

  if (safePeriod === 'weekly') {
    startDate.setDate(now.getDate() - 6);
    startDate.setHours(0, 0, 0, 0);
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      labels.push(d.toISOString().split('T')[0]);
    }
  } else if (safePeriod === 'yearly') {
    startDate.setMonth(now.getMonth() - 11);
    startDate.setDate(1);
    startDate.setHours(0, 0, 0, 0);
    groupByFormat = '%Y-%m';
    for (let i = 11; i >= 0; i -= 1) {
      const d = new Date(now);
      d.setMonth(now.getMonth() - i);
      labels.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }
  } else {
    startDate.setDate(now.getDate() - 29);
    startDate.setHours(0, 0, 0, 0);
    for (let i = 29; i >= 0; i -= 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      labels.push(d.toISOString().split('T')[0]);
    }
  }

  const results = await Order.aggregate([
    {
      $match: {
        isDraft: { $ne: true },
        isDeleted: { $ne: true },
        createdAt: { $gte: startDate, $lte: now },
      },
    },
    {
      $group: {
        _id: {
          $dateToString: { format: groupByFormat, date: '$createdAt' },
        },
        revenue: { $sum: '$totalAmount' },
        orders: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const dataMap = new Map(
    (Array.isArray(results) ? results : []).map((row) => [row._id, { revenue: Number(row.revenue || 0), orders: Number(row.orders || 0) }])
  );

  return labels.map((dateLabel) => {
    const data = dataMap.get(dateLabel) || { revenue: 0, orders: 0 };
    let displayLabel = dateLabel;

    if (safePeriod === 'weekly') {
      displayLabel = new Date(dateLabel).toLocaleDateString('en-US', { weekday: 'short' });
    } else if (safePeriod === 'monthly') {
      displayLabel = new Date(dateLabel).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } else if (safePeriod === 'yearly') {
      const [year, month] = dateLabel.split('-');
      const d = new Date(Number(year), Number(month) - 1, 1);
      displayLabel = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    }

    return {
      rawDate: dateLabel,
      date: displayLabel,
      revenue: data.revenue,
      orders: data.orders,
    };
  });
}

/** Counts for the dashboard's "Needs attention" list. Read live so it is never stale. */
export async function getAdminTodo() {
  await mongooseConnect();
  const open = { isDeleted: { $ne: true }, isDraft: { $ne: true } };

  const [bankPending, newOrders, inProcess, packed, outOfStock, noPhoto] = await Promise.all([
    Order.countDocuments({ ...open, paymentStatus: 'Pending Bank Verification', status: { $ne: 'Returned' } }),
    Order.countDocuments({ ...open, status: getOrderStatusQueryValue('Order Confirmed') }),
    Order.countDocuments({ ...open, status: getOrderStatusQueryValue('In Process') }),
    Order.countDocuments({ ...open, status: getOrderStatusQueryValue('Packed') }),
    Product.countDocuments({ showOnStore: true, StockStatus: 'Out of Stock' }),
    // The storefront only shows https images, so anything else looks like a missing photo.
    Product.find({ showOnStore: true, 'Images.url': { $not: /^https:/ } }).select('Name').limit(5).lean(),
  ]);

  return {
    bankPending,
    newOrders,
    inProcess,
    packed,
    outOfStock,
    noPhoto: noPhoto.map((p) => ({ id: String(p._id), name: p.Name || 'Unnamed product' })),
  };
}

/** Revenue and orders per day or month, for the chart API. Unlike getAdminChartData, it counts every order. */
export async function getOrdersChart(period, range = {}) {
  await mongooseConnect();

  const now = new Date();
  now.setHours(23, 59, 59, 999);
  
  let startDate = new Date(now);
  let groupByFormat = '';
  let generateLabels = [];

  if (period === 'weekly') {
    startDate.setDate(now.getDate() - 6);
    startDate.setHours(0, 0, 0, 0);
    groupByFormat = '%Y-%m-%d';
    
    // Generate last 7 days
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      generateLabels.push(d.toISOString().split('T')[0]);
    }
  } else if (period === 'monthly') {
    startDate.setDate(now.getDate() - 29);
    startDate.setHours(0, 0, 0, 0);
    groupByFormat = '%Y-%m-%d';
    
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      generateLabels.push(d.toISOString().split('T')[0]);
    }
  } else if (period === 'yearly') {
    startDate.setMonth(now.getMonth() - 11);
    startDate.setDate(1);
    startDate.setHours(0, 0, 0, 0);
    groupByFormat = '%Y-%m';
    
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now);
      d.setMonth(now.getMonth() - i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      generateLabels.push(`${yyyy}-${mm}`);
    }
  } else if (period === 'custom') {
      const from = range.from;
      const to = range.to;
      if (from && to) {
          startDate = new Date(from);
          now.setTime(new Date(to).getTime());
          now.setHours(23, 59, 59, 999);
      } else {
          // default fallback to monthly if custom parameters are malformed
          startDate.setDate(now.getDate() - 29);
          startDate.setHours(0, 0, 0, 0);
      }
      groupByFormat = '%Y-%m-%d';
  }

  const aggregationPipeline = [
    {
      $match: {
        createdAt: { $gte: startDate, $lte: now },
      },
    },
    {
      $group: {
        _id: {
          $dateToString: { format: groupByFormat, date: '$createdAt' },
        },
        revenue: { $sum: '$totalAmount' },
        orders: { $sum: 1 },
      },
    },
    {
      $sort: { _id: 1 },
    },
  ];

  const results = await Order.aggregate(aggregationPipeline);

  const dataMap = new Map();
  results.forEach((row) => {
    dataMap.set(row._id, { revenue: row.revenue, orders: row.orders });
  });

  let finalData = [];
  
  if (period !== 'custom') {
      finalData = generateLabels.map((dateLabel) => {
          const data = dataMap.get(dateLabel) || { revenue: 0, orders: 0 };
          
          // Format label
          let displayLabel = dateLabel;
          if (period === 'weekly') {
              displayLabel = new Date(dateLabel).toLocaleDateString('en-US', { weekday: 'short' });
          } else if (period === 'monthly') {
              displayLabel = new Date(dateLabel).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          } else if (period === 'yearly') {
              const [year, month] = dateLabel.split('-');
              const d = new Date(Number(year), Number(month) - 1, 1);
              displayLabel = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
          }

          return {
              rawDate: dateLabel,
              date: displayLabel,
              revenue: data.revenue,
              orders: data.orders,
          };
      });
  } else {
      // Just return the sorted database items for custom without gap filling
       finalData = results.map(row => {
          return {
              rawDate: row._id,
              date: new Date(row._id).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
              revenue: row.revenue,
              orders: row.orders,
          }
       });
  }

  return finalData;
}

/** Totals, monthly orders, top sellers and recent orders, for the dashboard API. */
export async function getDashboardApiData() {
  await mongooseConnect();

  // --- Monthly Orders (last 6 months) ---
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [totalOrders, pendingOrders, revenueAgg, customersAgg, monthlyOrdersAgg, topSellersAgg, recentOrders] = await Promise.all([
    Order.countDocuments(),
    Order.countDocuments({ status: getOrderStatusQueryValue(DEFAULT_ORDER_STATUS) }),
    Order.aggregate([{ $group: { _id: null, total: { $sum: '$totalAmount' } } }]),
    Order.aggregate([{ $group: { _id: '$customerName' } }, { $count: 'count' }]),
    Order.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          orders: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    Order.aggregate([
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.name',
          totalSold: { $sum: '$items.quantity' },
          image: { $first: '$items.image' },
          productId: { $first: '$items.productId' },
        },
      },
      { $sort: { totalSold: -1 } },
      { $limit: 5 },
      {
        $project: {
          _id: 0,
          name: '$_id',
          totalSold: 1,
          image: 1,
          productId: 1,
        },
      },
    ]),
    Order.find({})
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
  ]);
  const totalRevenue = revenueAgg[0]?.total || 0;
  const totalCustomers = customersAgg[0]?.count || 0;

  const monthNames = [
    '', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];

  // Fill in all 6 months (including zero-order months)
  const monthlyOrders = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const found = monthlyOrdersAgg.find(
      (m) => m._id.year === year && m._id.month === month
    );
    monthlyOrders.push({
      month: monthNames[month],
      orders: found ? found.orders : 0,
    });
  }

  const safeRecentOrders = recentOrders.map((o) => ({
    _id: o._id.toString(),
    orderId: o.orderId,
    customerName: o.customerName,
    totalAmount: o.totalAmount,
    status: normalizeOrderStatus(o.status),
    createdAt: o.createdAt,
  }));

  return {
    summary: { totalOrders, totalRevenue, totalCustomers, pendingOrders },
    monthlyOrders,
    topSellers: topSellersAgg,
    recentOrders: safeRecentOrders,
  };
}
