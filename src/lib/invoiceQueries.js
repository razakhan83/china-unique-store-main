import 'server-only';

import { cache } from 'react';
import mongoose from 'mongoose';

import mongooseConnect from '@/lib/mongooseConnect';
import Invoice from '@/models/Invoice';
import Payment from '@/models/Payment';
import Product from '@/models/Product';

// Invoice reads for admin pages and API routes. These do not check who is asking:
// call requireAdmin() or requireApiAdmin() first.

/** First image of each product, keyed by both its id and its slug. */
async function findProductImages(productIds) {
  const ids = productIds.filter(Boolean).map(String);
  if (ids.length === 0) return {};

  const objectIds = ids.filter((id) => /^[0-9a-f]{24}$/i.test(id));
  const products = await Product.find({ $or: [{ _id: { $in: objectIds } }, { slug: { $in: ids } }] })
    .select('Images slug')
    .lean()
    .catch(() => []);

  const images = {};
  for (const product of products) {
    const url = product.Images?.[0]?.url;
    if (!url) continue;
    images[product._id.toString()] = url;
    if (product.slug) images[product.slug] = url;
  }
  return images;
}

export async function loadInvoices({ page = 1, limit = 20, search = '', status = 'ALL' }) {
  await mongooseConnect();

  const isTrash = status === 'TRASH';
  const query = { isDeleted: isTrash };

  if (!isTrash && status && status !== 'ALL') {
    query.status = status;
  }
  if (search && search.trim()) {
    const s = search.trim();
    query.$or = [
      { invoiceNumber: { $regex: s, $options: 'i' } },
      { orderId: { $regex: s, $options: 'i' } },
      { customerName: { $regex: s, $options: 'i' } },
      { customerPhone: { $regex: s, $options: 'i' } },
    ];
  }

  const skip = (Math.max(1, page) - 1) * limit;

  // Lightweight query using lean and select for server performance
  const [invoices, totalCount, aggregateStats, trashCount] = await Promise.all([
    Invoice.find(query)
      .select('invoiceNumber orderId customerName invoiceDate dueDate totalAmount balanceDue paidAmount status createdAt isDeleted deletedAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Invoice.countDocuments(query),
    Invoice.aggregate([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: null,
          totalUnpaid: { $sum: '$balanceDue' },
          draftCount: {
            $sum: {
              $cond: [{ $eq: ['$status', 'DRAFT'] }, 1, 0],
            },
          },
          sentCount: {
            $sum: {
              $cond: [{ $eq: ['$status', 'SENT'] }, 1, 0],
            },
          },
        },
      },
    ]),
    Invoice.countDocuments({ isDeleted: true }),
  ]);

  const stats = aggregateStats[0] || { totalUnpaid: 0, draftCount: 0, sentCount: 0 };
  stats.trashCount = trashCount;

  return {
    invoices: invoices.map((inv) => ({
      ...inv,
      _id: inv._id.toString(),
      invoiceDate: inv.invoiceDate?.toISOString() || null,
      dueDate: inv.dueDate?.toISOString() || null,
      createdAt: inv.createdAt?.toISOString() || null,
      deletedAt: inv.deletedAt?.toISOString() || null,
    })),
    totalCount,
    totalPages: Math.ceil(totalCount / limit),
    stats,
  };
}

/** Cached per page render, because the page title and the page body both need the invoice. */
export const loadInvoiceById = cache(async (id) => {
  if (!id) return null;
  await mongooseConnect();

  const query = mongoose.Types.ObjectId.isValid(id)
    ? { $or: [{ _id: id }, { invoiceNumber: id }] }
    : { invoiceNumber: id };

  const invoice = await Invoice.findOne(query).lean();
  if (!invoice) return null;

  const [payments, productImages] = await Promise.all([
    Payment.find({ invoiceId: invoice._id }).sort({ paymentDate: -1 }).lean(),
    findProductImages((invoice.items || []).filter((item) => !item.image).map((item) => item.productId)),
  ]);

  return {
    ...invoice,
    _id: invoice._id.toString(),
    storeLogoUrl: '/Chaina-Store-Logo1.png',
    orderRef: invoice.orderRef ? invoice.orderRef.toString() : null,
    invoiceDate: invoice.invoiceDate ? invoice.invoiceDate.toISOString() : null,
    dueDate: invoice.dueDate ? invoice.dueDate.toISOString() : null,
    createdAt: invoice.createdAt ? invoice.createdAt.toISOString() : null,
    updatedAt: invoice.updatedAt ? invoice.updatedAt.toISOString() : null,
    deletedAt: invoice.deletedAt ? invoice.deletedAt.toISOString() : null,
    items: (invoice.items || []).map((it) => {
      const fallbackImg = it.productId ? productImages[it.productId.toString()] : '';
      return {
        ...it,
        _id: it._id ? it._id.toString() : undefined,
        image: it.image || fallbackImg || '',
      };
    }),
    payments: payments.map((p) => ({
      ...p,
      _id: p._id.toString(),
      invoiceId: p.invoiceId.toString(),
      paymentDate: p.paymentDate ? p.paymentDate.toISOString() : null,
      createdAt: p.createdAt ? p.createdAt.toISOString() : null,
    })),
  };
});
