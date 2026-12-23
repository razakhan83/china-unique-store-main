'use server';

import { hasPermission } from '@/features/user/user-permissions';
import { ExpectedError } from '@/features/order/order-errors';
import { CheckoutError } from '@/features/order/order-fulfillment';
import { saveOrderWithStock, syncOrderStock, withStockTransaction } from '@/features/order/order-inventory';
import { applyPayment, invoiceStatus } from '@/features/order/order-settlement';
import { isOrderPaid } from '@/features/order/order-payment';
import { revalidatePath, updateTag } from 'next/cache';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import { dashboardTags } from '@/features/dashboard/dashboard-cache';
import { authOptions } from '@/features/user/user-auth';
import mongoose from 'mongoose';
import mongooseConnect from '@/lib/mongooseConnect';
import Counter from '@/models/Counter';
import Invoice from '@/models/Invoice';
import Payment from '@/models/Payment';
import Order from '@/models/Order';
import Product from '@/models/Product';
import ManualCustomer from '@/models/ManualCustomer';
import { normalizePhone } from '@/features/user/user-admin-emails';
import { requireApiAdmin } from '@/features/user/user-guards';
import { takeNextInvoiceNumber } from '@/features/invoice/invoice-number';

// null counts as "not sent".
const textInput = z.string().max(10000, 'Text is too long').nullish().transform((value) => value ?? undefined);
const dateInput = z.union([z.string().max(50), z.date()]).nullish();
const invoiceIdSchema = z.string('Invoice not found.').regex(/^[0-9a-f]{24}$/i, 'Invoice not found.');
const invoiceIdsSchema = z.array(invoiceIdSchema, 'Select at least one invoice.').max(500, 'Select at most 500 invoices.');

// Amounts and line fields stay open here: the code below turns each one into a safe number or text.
const invoiceSchema = z.object({
  invoiceNumber: textInput,
  customerName: textInput,
  customerPhone: textInput,
  customerEmail: textInput,
  customerAddress: textInput,
  customerCity: textInput,
  location: textInput,
  invoiceDate: dateInput,
  dueDate: dateInput,
  terms: textInput,
  salesperson: textInput,
  items: z
    .array(z.record(z.string(), z.unknown()))
    .max(500, 'An invoice can have at most 500 lines.')
    .nullish()
    .transform((value) => value ?? undefined),
  discountAmount: z.unknown().optional(),
  discountPercentage: z.unknown().optional(),
  shippingAmount: z.unknown().optional(),
  previousBalance: z.unknown().optional(),
  customerNotes: textInput,
  termsAndConditions: textInput,
  status: textInput,
  createLinkedOrder: z.boolean().optional(),
});

const paymentSchema = z.object({
  invoiceId: invoiceIdSchema,
  amount: z.unknown().optional(), // checked by applyPayment()
  paymentDate: dateInput,
  paymentMode: textInput,
  referenceNumber: textInput,
  notes: textInput,
});

const draftProductSchema = z.object({
  name: z.string('Product name is required.').trim().min(1, 'Product name is required.').max(500, 'Product name is too long.'),
  description: textInput,
  price: z.unknown().optional(),
  sku: textInput,
  image: z.string().max(6_000_000, 'Image is too large.').nullish(), // may be a data URL
});

const requiredCustomerText = z
  .string('Name and phone are required')
  .trim()
  .min(1, 'Name and phone are required')
  .max(200, 'Name or phone is too long');
const manualCustomerSchema = z.object({
  name: requiredCustomerText,
  phone: requiredCustomerText,
  email: textInput,
  address: textInput,
  city: textInput,
});

/** The checked input. Throws the first problem, so a transaction of the caller rolls back. */
function parseInput(schema, input) {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw new ExpectedError(parsed.error.issues[0].message);
  return parsed.data;
}

/**
 * Runs an action and returns failures as { success: false, error }, because production hides
 * thrown messages from the browser. Transactions inside `work` have rolled back by then.
 * When the caller has its own transaction open, failures keep throwing: that rolls back the
 * caller's writes too, and lets MongoDB retry transient errors.
 */
async function runAction(failureMessage, work) {
  try {
    return await work();
  } catch (error) {
    if (mongoose.transactionAsyncLocalStorage?.getStore()?.session) throw error;
    if (error instanceof ExpectedError || error instanceof CheckoutError) {
      return { success: false, error: error.message };
    }
    console.error(`${failureMessage}:`, error);
    return { success: false, error: failureMessage };
  }
}

async function assertAdmin(isMutation = true, requireRealAdmin = false) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, isMutation ? 'editOrders' : 'viewOrders')) {
    throw new ExpectedError('Unauthorized access');
  }
  if ((isMutation || requireRealAdmin) && session.user?.isDemo) {
    throw new ExpectedError('Demo Mode: Access to real customer data is restricted.');
  }
  return session;
}

function makeOrderId() {
  return `ORD-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
}

export async function getNextInvoiceNumberAction() {
  return runAction('Failed to fetch next invoice number', async () => {
    await assertAdmin(true);
    return { success: true, nextNumber: await takeNextInvoiceNumber() };
  });
}

async function takeNextPaymentNumber() {
  const counter = await Counter.findOneAndUpdate(
    { _id: 'payment_number' },
    { $inc: { seq: 1 } },
    { returnDocument: 'after', upsert: true }
  );
  return `PAY-${String(counter.seq).padStart(5, '0')}`;
}

export async function getCustomerPreviousBalanceAction(phone) {
  return runAction('Failed to load previous balance', async () => {
    await assertAdmin(false, true);
    if (!phone) return { success: true, previousBalance: 0, unpaidCount: 0 };
    await mongooseConnect();

    const normPhone = normalizePhone(phone);
    if (!normPhone) return { success: true, previousBalance: 0, unpaidCount: 0 };

    const unpaidInvoices = await Invoice.find({
      customerPhone: { $regex: normPhone, $options: 'i' },
      status: { $in: ['SENT', 'PARTIALLY_PAID', 'DRAFT'] },
      isDeleted: false,
    })
      .select('balanceDue')
      .lean();

    const previousBalance = unpaidInvoices.reduce((sum, inv) => sum + (inv.balanceDue || 0), 0);
    return { success: true, previousBalance, unpaidCount: unpaidInvoices.length };
  });
}

export async function quickCreateDraftProductAction(productData) {
  return runAction('Failed to save item', async () => {
    await assertAdmin(true);
    await mongooseConnect();

    const { name, description = '', price = 0, sku = '', image = '' } = parseInput(draftProductSchema, productData);

    const numPrice = Number(price) || 0;

    const Category = (await import('@/models/Category')).default;
    let cat = await Category.findOne({}).select('_id').lean();
    if (!cat) {
      cat = await Category.create({ name: 'General', slug: 'general' });
    }

    const slugBase = (name.trim() || 'item')
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^\w\-]+/g, '');
    const uniqueSlug = `${slugBase}-${Date.now().toString(36)}`;

    const newProduct = await Product.create({
      Name: name.trim(),
      Description: description.trim(),
      Price: numPrice,
      compareAtPrice: numPrice,
      slug: uniqueSlug,
      Images: image ? [{ url: image }] : [],
      Category: [cat._id],
      showOnStore: false, // Draft on website as requested!
      stockQuantity: 999,
      StockStatus: 'In Stock',
    });
    revalidatePath('/admin/products');

    return {
      success: true,
      product: {
        _id: newProduct._id.toString(),
        productId: newProduct._id.toString(),
        name: newProduct.Name,
        description: newProduct.Description || '',
        price: newProduct.Price,
        image: newProduct.Images?.[0]?.url || '',
        sku: sku.trim(),
      },
    };
  });
}

export async function createInvoiceAction(formData) {
  return runAction('Failed to create invoice', async () => {
    await assertAdmin(true);
    await mongooseConnect();

    const {
      invoiceNumber: customInvNum,
      customerName,
      customerPhone,
      customerEmail,
      customerAddress,
      customerCity,
      location = 'Unique Items Collection',
      invoiceDate,
      dueDate,
      terms = 'Due on Receipt',
      salesperson = '',
      items = [],
      discountAmount: flatDiscountAmount,
      discountPercentage = 0,
      shippingAmount = 0,
      previousBalance = 0,
      customerNotes = '1. Thank you for choosing us. We look forward to serving you again.',
      termsAndConditions = '',
      status = 'DRAFT',
      createLinkedOrder = true,
    } = parseInput(invoiceSchema, formData);

    if (!customerName || !customerName.trim()) {
      throw new ExpectedError('Customer name is required.');
    }
    if (!items || items.length === 0) {
      throw new ExpectedError('At least one line item is required.');
    }

    let finalInvoiceNum = customInvNum?.trim();
    if (!finalInvoiceNum) {
      finalInvoiceNum = await takeNextInvoiceNumber();
    } else {
      const existing = await Invoice.findOne({ invoiceNumber: finalInvoiceNum });
      if (existing) {
        finalInvoiceNum = await takeNextInvoiceNumber();
      }
    }

    const parsedItems = items.map((it) => {
      const qty = Math.max(1, Number(it.quantity) || 1);
      const prc = Math.max(0, Number(it.price) || 0);
      return {
        productId: String(it.productId || ''),
        name: String(it.name || 'Unnamed Item').trim(),
        description: String(it.description || '').trim(),
        image: String(it.image || '').trim(),
        quantity: qty,
        price: prc,
        amount: qty * prc,
      };
    });

    const subtotal = parsedItems.reduce((sum, item) => sum + item.amount, 0);
    // Support flat PKR discount (new) or fallback to percentage (legacy)
    let discountAmount;
    if (flatDiscountAmount !== undefined && flatDiscountAmount !== null) {
      discountAmount = Math.max(0, Number(flatDiscountAmount) || 0);
    } else {
      const pct = Math.max(0, Math.min(100, Number(discountPercentage) || 0));
      discountAmount = Math.round((subtotal * pct) / 100);
    }
    const shipAmt = Math.max(0, Number(shippingAmount) || 0);
    const prevBal = Math.max(0, Number(previousBalance) || 0);

    const totalAmount = Math.max(0, subtotal - discountAmount + shipAmt + prevBal);
    const balanceDue = totalAmount; // Initially no payment recorded

    if (!['DRAFT', 'SENT'].includes(status)) throw new ExpectedError('Create a draft or sent invoice before recording payments.');
    const { invoice, newOrder } = await withStockTransaction(() => createLinkedRecords());
    async function createLinkedRecords() {
      const invoice = await Invoice.create({
        invoiceNumber: finalInvoiceNum,
        customerName: customerName.trim(),
        customerPhone: (customerPhone || '').trim(),
        customerEmail: (customerEmail || '').trim().toLowerCase(),
        customerAddress: (customerAddress || '').trim(),
        customerCity: (customerCity || '').trim(),
        location,
        invoiceDate: invoiceDate ? new Date(invoiceDate) : new Date(),
        dueDate: dueDate ? new Date(dueDate) : new Date(),
        terms,
        salesperson,
        items: parsedItems,
        subtotal,
        discountPercentage: 0,
        discountAmount,
        shippingAmount: shipAmt,
        previousBalance: prevBal,
        totalAmount,
        paidAmount: 0,
        balanceDue,
        status: status || 'DRAFT',
        customerNotes,
        termsAndConditions,
      });

      // 2-Way Sync: Auto-create corresponding Order in database (if requested)
      let newOrder = null;
      if (createLinkedOrder) {
        const orderId = makeOrderId();
        newOrder = await Order.create({
          orderId,
          customerName: invoice.customerName,
          customerPhone: invoice.customerPhone,
          customerEmail: invoice.customerEmail,
          customerAddress: invoice.customerAddress,
          customerCity: invoice.customerCity,
          items: parsedItems.map((it) => ({
            productId: it.productId,
            name: it.name,
            price: it.price,
            quantity: it.quantity,
            image: it.image,
          })),
          totalAmount,
          shippingAmount: shipAmt,
          paymentStatus: 'COD',
          status: 'Order Confirmed',
          invoiceId: invoice._id,
          invoiceNumber: invoice.invoiceNumber,
          isDraft: status === 'DRAFT',
        });

        if (!newOrder.isDraft) {
          await syncOrderStock(newOrder._id, { publishing: true });
        }

        // Update Invoice with Order link
        invoice.orderId = newOrder.orderId;
        invoice.orderRef = newOrder._id;
        await invoice.save();
      }
      return { invoice, newOrder };
    }


    // Save customer to ManualCustomers if phone provided
    if (invoice.customerPhone) {
      const existingCust = await ManualCustomer.findOne({ phone: invoice.customerPhone });
      if (!existingCust) {
        await ManualCustomer.create({
          name: invoice.customerName,
          phone: invoice.customerPhone,
          email: invoice.customerEmail,
          address: invoice.customerAddress,
          city: invoice.customerCity,
        }).catch(() => {});
      }
    }

    revalidatePath('/admin/invoices');
    revalidatePath('/admin/orders');
    updateTag(dashboardTags.all);

    return {
      success: true,
      invoiceId: invoice._id.toString(),
      invoiceNumber: invoice.invoiceNumber,
      orderId: newOrder?.orderId ?? null,
    };
  });
}

export async function updateInvoiceAction(rawInvoiceId, formData) {
  return runAction('Failed to update invoice', async () => {
    await assertAdmin(true);
    const invoiceId = parseInput(invoiceIdSchema, rawInvoiceId);
    const fields = parseInput(invoiceSchema, formData);
    await mongooseConnect();
    await withStockTransaction(() => editInvoice(invoiceId, fields));
    revalidatePath('/admin/invoices');
    revalidatePath(`/admin/invoices/${invoiceId}`);
    revalidatePath('/admin/orders');
    updateTag(dashboardTags.all);
    return { success: true };
  });
}

async function editInvoice(invoiceId, formData) {
  const invoice = await Invoice.findById(invoiceId);
  if (!invoice || invoice.isDeleted) {
    throw new ExpectedError('Invoice not found.');
  }

  const {
    customerName,
    customerPhone,
    customerEmail,
    customerAddress,
    customerCity,
    location,
    invoiceDate,
    dueDate,
    terms,
    salesperson,
    items = [],
    discountAmount: flatDiscountAmount,
    discountPercentage = 0,
    shippingAmount = 0,
    previousBalance = 0,
    customerNotes,
    termsAndConditions,
    status,
  } = formData;

  if (customerName) invoice.customerName = customerName.trim();
  if (customerPhone !== undefined) invoice.customerPhone = customerPhone.trim();
  if (customerEmail !== undefined) invoice.customerEmail = customerEmail.trim().toLowerCase();
  if (customerAddress !== undefined) invoice.customerAddress = customerAddress.trim();
  if (customerCity !== undefined) invoice.customerCity = customerCity.trim();
  if (location) invoice.location = location;
  if (invoiceDate) invoice.invoiceDate = new Date(invoiceDate);
  if (dueDate) invoice.dueDate = new Date(dueDate);
  if (terms) invoice.terms = terms;
  if (salesperson !== undefined) invoice.salesperson = salesperson;
  if (customerNotes !== undefined) invoice.customerNotes = customerNotes;
  if (termsAndConditions !== undefined) invoice.termsAndConditions = termsAndConditions;

  if (items && items.length > 0) {
    invoice.items = items.map((it) => {
      const qty = Math.max(1, Number(it.quantity) || 1);
      const prc = Math.max(0, Number(it.price) || 0);
      return {
        productId: String(it.productId || ''),
        name: String(it.name || 'Unnamed Item').trim(),
        description: String(it.description || '').trim(),
        image: String(it.image || '').trim(),
        quantity: qty,
        price: prc,
        amount: qty * prc,
      };
    });
  }

  const subtotal = invoice.items.reduce((sum, item) => sum + item.amount, 0);
  let discountAmount;
  if (flatDiscountAmount !== undefined && flatDiscountAmount !== null) {
    discountAmount = Math.max(0, Number(flatDiscountAmount) || 0);
  } else if (discountPercentage !== undefined && discountPercentage !== null) {
    const pct = Math.max(0, Math.min(100, Number(discountPercentage) || 0));
    discountAmount = Math.round((subtotal * pct) / 100);
  } else {
    discountAmount = invoice.discountAmount || 0;
  }
  const shipAmt = Math.max(0, Number(shippingAmount ?? invoice.shippingAmount) || 0);
  const prevBal = Math.max(0, Number(previousBalance ?? invoice.previousBalance) || 0);

  invoice.subtotal = subtotal;
  invoice.discountPercentage = 0;
  invoice.discountAmount = discountAmount;
  invoice.shippingAmount = shipAmt;
  invoice.previousBalance = prevBal;
  invoice.totalAmount = Math.max(0, subtotal - discountAmount + shipAmt + prevBal);

  // Recalculate balance due based on existing payments
  invoice.balanceDue = Math.max(0, invoice.totalAmount - (invoice.paidAmount || 0));

  invoice.status = invoiceStatus(invoice.totalAmount, invoice.paidAmount, status || invoice.status);

  await invoice.save();

  // 2-Way Sync: Update linked Order
  if (invoice.orderRef || invoice.orderId) {
    const query = invoice.orderRef ? { _id: invoice.orderRef } : { orderId: invoice.orderId };
    const order = await Order.findOne(query);
    if (!order) throw new ExpectedError('Linked order not found.');
    if (isOrderPaid(order) && invoice.totalAmount !== order.totalAmount) {
      throw new ExpectedError('Cannot change the total of a paid order.');
    }
    const wasDraft = order.isDraft;
    const previous = [...order.items];
    const lines = invoice.items.map((it) => {
      const index = previous.findIndex((line) => line.productId === it.productId);
      const original = index === -1 ? null : previous.splice(index, 1)[0];
      return {
        ...original?.toObject(),
        productId: it.productId,
        name: it.name,
        price: it.price,
        quantity: it.quantity,
        image: it.image,
      };
    });
    const replaceItems =
      previous.length > 0 ||
      lines.some(
        (line, i) => line.productId !== order.items[i]?.productId || line.quantity !== order.items[i]?.quantity,
      );
    if (replaceItems && ['Shipped', 'Out For Delivery', 'Delivered'].includes(order.status)) {
      throw new ExpectedError('Cannot change quantities after dispatch.');
    }
    order.set({
      customerName: invoice.customerName,
      customerPhone: invoice.customerPhone,
      customerEmail: invoice.customerEmail,
      customerAddress: invoice.customerAddress,
      customerCity: invoice.customerCity,
      totalAmount: invoice.totalAmount,
      shippingAmount: invoice.shippingAmount,
      items: lines,
      // Checkout also produces DRAFT invoices for already published orders.
      isDraft: wasDraft && ['DRAFT', 'CANCELLED'].includes(invoice.status),
    });
    if (invoice.status === 'PAID') order.paymentStatus = 'Paid';
    await saveOrderWithStock(order, { publishing: wasDraft && !order.isDraft, replaceItems });
  }
}

async function setInvoiceTrash(rawInvoiceIds, isDeleted) {
  await assertAdmin(true);
  const invoiceIds = parseInput(invoiceIdsSchema, rawInvoiceIds);
  await mongooseConnect();
  const count = await withStockTransaction(async () => {
    const invoices = await Invoice.find({ _id: { $in: invoiceIds } })
      .select('orderRef orderId')
      .lean();
    if (!invoices.length) throw new ExpectedError('Invoice not found.');
    const fields = { isDeleted, deletedAt: isDeleted ? new Date() : null };
    await Invoice.updateMany({ _id: { $in: invoiceIds } }, { $set: fields });
    const orders = await Order.find({
      $or: [
        { _id: { $in: invoices.map((i) => i.orderRef).filter(Boolean) } },
        {
          orderId: {
            $in: invoices
              .filter((i) => !i.orderRef)
              .map((i) => i.orderId)
              .filter(Boolean),
          },
        },
      ],
    })
      .select('_id')
      .lean();
    await Order.updateMany({ _id: { $in: orders.map((o) => o._id) } }, { $set: fields });
    for (const order of orders) await syncOrderStock(order._id);
    return invoices.length;
  });
  revalidatePath('/admin/invoices');
  revalidatePath('/admin/orders');
  updateTag(dashboardTags.all);
  return { success: true, count };
}

export async function deleteInvoiceAction(invoiceId) {
  return runAction('Failed to delete invoice', async () => {
    return setInvoiceTrash([invoiceId], true);
  });
}

export async function restoreInvoiceAction(invoiceId) {
  return runAction('Failed to restore invoice', async () => {
    return setInvoiceTrash([invoiceId], false);
  });
}

export async function bulkMarkInvoicesSentAction(invoiceIds = []) {
  return runAction('Failed to mark as sent', async () => {
    await assertAdmin(true);
    await mongooseConnect();

    const ids = Array.from(new Set(parseInput(invoiceIdsSchema, invoiceIds)));
    if (ids.length === 0) throw new ExpectedError('Select at least one invoice.');

    const updatedIds = await withStockTransaction(async () => {
      const invoices = await Invoice.find({ _id: { $in: ids }, isDeleted: false, status: 'DRAFT', paidAmount: 0 });
      for (const invoice of invoices) await changeStatus(invoice, 'SENT');
      return invoices.map(i => String(i._id));
    });

    revalidatePath('/admin/orders');
    updateTag(dashboardTags.all);
    revalidatePath('/admin/invoices');
    return { success: true, count: updatedIds.length, updatedIds };
  });
}

export async function bulkDeleteInvoicesAction(invoiceIds = []) {
  return runAction('Failed to move to trash', async () => {
    return setInvoiceTrash(invoiceIds, true);
  });
}

export async function bulkRestoreInvoicesAction(invoiceIds = []) {
  return runAction('Failed to restore invoices', async () => {
    return setInvoiceTrash(invoiceIds, false);
  });
}

export async function emptyInvoiceTrashAction() {
  return runAction('Failed to empty trash', async () => {
    await assertAdmin(true);
    await mongooseConnect();

    const result = await Invoice.deleteMany({ isDeleted: true });
    revalidatePath('/admin/invoices');
    return { success: true, deletedCount: result.deletedCount };
  });
}

export async function recordPaymentAction(payload) {
  return runAction('Failed to record payment', async () => {
    await assertAdmin(true);
    const paymentData = parseInput(paymentSchema, payload);
    await mongooseConnect();
    const result = await withStockTransaction(() => recordPayment(paymentData));
    revalidatePath('/admin/invoices');
    revalidatePath(`/admin/invoices/${paymentData.invoiceId}`);
    revalidatePath('/admin/payments');
    revalidatePath('/admin/orders');
    updateTag(dashboardTags.all);
    return result;
  });
}

async function recordPayment(paymentData) {
  const { invoiceId, amount, paymentDate, paymentMode, referenceNumber, notes } = paymentData;

  const invoice = await Invoice.findById(invoiceId);
  if (!invoice || invoice.isDeleted) {
    throw new ExpectedError('Invoice not found.');
  }

  const numAmount = Number(amount);
  const settlement = applyPayment(invoice, numAmount);

  const paymentNumber = await takeNextPaymentNumber();

  const payment = await Payment.create({
    paymentNumber,
    invoiceId: invoice._id,
    invoiceNumber: invoice.invoiceNumber,
    orderId: invoice.orderId || '',
    customerName: invoice.customerName,
    customerPhone: invoice.customerPhone,
    amount: numAmount,
    paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
    paymentMode: paymentMode || 'Cash',
    referenceNumber: (referenceNumber || '').trim(),
    notes: (notes || '').trim(),
  });

  invoice.set(settlement);
  await invoice.save();

  // Sync payment status to order. A part payment changes nothing: the order stays COD,
  // or stays waiting for bank verification.
  if (invoice.status === 'PAID' && (invoice.orderRef || invoice.orderId)) {
    const query = invoice.orderRef ? { _id: invoice.orderRef } : { orderId: invoice.orderId };
    await Order.updateOne(query, { $set: { paymentStatus: 'Paid' } });
  }

  return { success: true, paymentId: payment._id.toString(), paymentNumber: payment.paymentNumber };
}

// Manually move/update invoice status (e.g. DRAFT -> SENT, SENT -> DRAFT, etc.)
export async function updateInvoiceStatusAction(rawInvoiceId, newStatus) {
  return runAction('Failed to update status', async () => {
    await assertAdmin();
    const invoiceId = parseInput(invoiceIdSchema, rawInvoiceId);
    await mongooseConnect();
    await withStockTransaction(async () => {
      const invoice = await Invoice.findById(invoiceId);
      if (!invoice || invoice.isDeleted) throw new ExpectedError('Invoice not found.');
      await changeStatus(invoice, newStatus);
    });
    revalidatePath('/admin/orders');
    updateTag(dashboardTags.all);
    revalidatePath('/admin/invoices');
    revalidatePath(`/admin/invoices/${invoiceId}`);
    return { success: true, status: newStatus };
  });
}

async function changeStatus(invoice, newStatus) {
  if (!['DRAFT', 'SENT', 'CANCELLED'].includes(newStatus) ||
      invoiceStatus(invoice.totalAmount, invoice.paidAmount, newStatus) !== newStatus) {
    throw new ExpectedError('Payment status is determined by recorded payments.');
  }
  invoice.status = newStatus;
  await invoice.save();
  if (newStatus === 'SENT' && (invoice.orderRef || invoice.orderId)) {
    const query = invoice.orderRef ? { _id: invoice.orderRef } : { orderId: invoice.orderId };
    const order = await Order.findOne({ ...query, isDraft: true, isDeleted: { $ne: true } });
    if (order) {
      order.isDraft = false;
      await saveOrderWithStock(order, { publishing: true });
    }
  }
}

export async function createManualCustomerAction(data) {
  try {
    const auth = await requireApiAdmin({ permission: 'viewCustomers' });
    if (auth.error) return await auth.error.json();

    const parsed = manualCustomerSchema.safeParse(data);
    if (!parsed.success) return { success: false, error: parsed.error.issues[0].message };

    await mongooseConnect();
    const customer = await ManualCustomer.create(parsed.data);
    revalidatePath('/admin/manual-customers');

    return { success: true, customer: JSON.parse(JSON.stringify(customer)) };
  } catch (error) {
    console.error('Create manual customer error:', error);
    return { success: false, error: 'Failed to create manual customer' };
  }
}

export async function updateManualCustomerAction(customerId, data) {
  try {
    const auth = await requireApiAdmin({ permission: 'viewCustomers' });
    if (auth.error) return await auth.error.json();

    const parsed = manualCustomerSchema.safeParse(data);
    if (!parsed.success) return { success: false, error: parsed.error.issues[0].message };

    await mongooseConnect();
    const customer = await ManualCustomer.findByIdAndUpdate(
      String(customerId),
      parsed.data,
      { new: true, runValidators: true }
    );

    if (!customer) {
      return { success: false, error: 'Customer not found' };
    }
    revalidatePath('/admin/manual-customers');

    return { success: true, customer: JSON.parse(JSON.stringify(customer)) };
  } catch (error) {
    console.error('Update manual customer error:', error);
    return { success: false, error: 'Failed to update manual customer' };
  }
}

export async function deleteManualCustomerAction(customerId) {
  try {
    const auth = await requireApiAdmin({ permission: 'viewCustomers' });
    if (auth.error) return await auth.error.json();
    await mongooseConnect();

    const customer = await ManualCustomer.findByIdAndDelete(String(customerId));

    if (!customer) {
      return { success: false, error: 'Customer not found' };
    }
    revalidatePath('/admin/manual-customers');

    return { success: true };
  } catch (error) {
    console.error('Delete manual customer error:', error);
    return { success: false, error: 'Failed to delete manual customer' };
  }
}
