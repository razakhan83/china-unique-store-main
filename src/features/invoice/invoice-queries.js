import 'server-only';
import { notFound } from 'next/navigation';
import { escapeRegex } from '@/lib/escapeRegex';

import { cache } from 'react';
import mongoose from 'mongoose';

import mongooseConnect from '@/lib/mongooseConnect';
import Invoice from '@/models/Invoice';
import ManualCustomer from '@/models/ManualCustomer';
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
    const s = escapeRegex(search.trim());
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

/** For the invoice pages: shows the 404 page when there is no such invoice. */
export async function getInvoiceForPage(id) {
  const invoice = await loadInvoiceById(id);
  if (!invoice) notFound();
  return invoice;
}

/** Recorded payments, newest first, optionally of one invoice. */
export async function loadPayments({ invoiceId = null, limit = 50 } = {}) {
  await mongooseConnect();

  const query = {};
  if (invoiceId) query.invoiceId = invoiceId;

  const payments = await Payment.find(query)
    .sort({ paymentDate: -1 })
    .limit(limit)
    .lean();

  return payments.map((p) => ({
    ...p,
    _id: p._id.toString(),
    invoiceId: p.invoiceId.toString(),
    paymentDate: p.paymentDate?.toISOString() || null,
    createdAt: p.createdAt?.toISOString() || null,
  }));
}

/** One page of manual customers as plain JSON data, newest first. */
export async function loadManualCustomers({ page = 1, limit = 12, search = '' } = {}) {
  await mongooseConnect();
  const skip = (page - 1) * limit;

  const query = {};
  if (search) {
    const regexQuery = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [
      { name: regexQuery },
      { phone: regexQuery },
      { email: regexQuery }
    ];
  }

  const [items, total] = await Promise.all([
    ManualCustomer.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ManualCustomer.countDocuments(query)
  ]);

  return {
    items: JSON.parse(JSON.stringify(items)),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit)
  };
}

/** Up to ten manual customers for the typeahead in the order and invoice forms. */
export async function searchManualCustomers(query) {
  if (!query || query.trim().length < 2) return [];
  await mongooseConnect();

  const regexQuery = new RegExp(escapeRegex(query.trim()), 'i');
  return ManualCustomer.find({
    $or: [
      { name: regexQuery },
      { phone: regexQuery }
    ]
  })
    .select('name phone email address city')
    .limit(10)
    .lean();
}
