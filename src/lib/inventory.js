import 'server-only';
import mongoose from 'mongoose';

import Order from '@/models/Order';
import Product from '@/models/Product';
import { CheckoutError } from '@/lib/orderFulfillment';

// The only place product stock is changed by orders.
//
// order.inventoryAdjusted = "this order is currently holding stock".
// items[].reservedQuantity = how many units were really taken for that line, so giving
// stock back can never create units that did not exist.

// Goods that have left the shop stay deducted even if the order record is trashed.
const LEFT_THE_SHOP = ['Shipped', 'Out For Delivery', 'Delivered'];

export function shouldOrderHoldStock(order) {
  if (!order || order.isDraft === true || order.status === 'Returned') return false;
  if (order.isDeleted === true) return LEFT_THE_SHOP.includes(order.status);
  return true;
}

function toLine(item) {
  const id = String(item?.productId || item?._id || '').trim();
  return mongoose.Types.ObjectId.isValid(id)
    ? {
        productId: new mongoose.Types.ObjectId(id),
        variantId: String(item?.variantId || '').trim(),
        quantity: Math.max(1, Number(item?.quantity) || 1),
      }
    : null;
}

// Product lists, the homepage and product pages are cached for a long time, so they must
// be told when something sells out or comes back.
async function refreshProductPages(productIds) {
  try {
    const { refreshProduct } = await import('@/lib/productCache');
    const products = await Product.find({ _id: { $in: productIds } }).select('slug').lean();
    products.forEach((product) => refreshProduct(product));
  } catch (error) {
    // Outside a Next.js request (scripts, tests) there is no cache to expire.
    console.warn('[inventory] Product cache not refreshed:', error.message);
  }
}

async function refreshStockStatus(productIds) {
  if (productIds.length === 0) return;
  const result = await Product.updateMany(
    { _id: { $in: productIds } },
    [{ $set: { StockStatus: { $cond: [{ $lte: ['$stockQuantity', 0] }, 'Out of Stock', 'In Stock'] } } }],
    { updatePipeline: true },
  );
  // Only real In Stock <-> Out of Stock changes count as modified.
  if (result?.modifiedCount > 0) await refreshProductPages(productIds);
}

async function addStock(line, quantity) {
  if (quantity <= 0) return;
  const inc = { stockQuantity: quantity };
  const options = {};
  if (line.variantId) {
    inc['variants.$[v].stockQuantity'] = quantity;
    options.arrayFilters = [{ 'v.id': line.variantId }];
  }
  await Product.updateOne({ _id: line.productId }, { $inc: inc }, options);
}

// Takes stock only if enough is left. The condition and the decrement are one atomic
// database operation, so two customers can never buy the same last unit.
async function takeExact(line) {
  const filter = { _id: line.productId, stockQuantity: { $gte: line.quantity } };
  const inc = { stockQuantity: -line.quantity };
  const options = {};
  if (line.variantId) {
    filter.variants = { $elemMatch: { id: line.variantId, stockQuantity: { $gte: line.quantity } } };
    inc['variants.$[v].stockQuantity'] = -line.quantity;
    options.arrayFilters = [{ 'v.id': line.variantId }];
  }
  const result = await Product.updateOne(filter, { $inc: inc }, options);
  return result.modifiedCount === 1;
}

// For admin actions, which are allowed to oversell: takes what is there, never below zero.
async function takeAvailable(line) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const product = await Product.findById(line.productId).select('stockQuantity variants').lean();
    if (!product) return 0;
    const variant = line.variantId ? product.variants?.find((v) => v.id === line.variantId) : null;
    const available = Math.max(0, Number((variant || product).stockQuantity) || 0);
    const quantity = Math.min(line.quantity, available, Math.max(0, Number(product.stockQuantity) || 0));
    if (quantity === 0) return 0;
    if (await takeExact({ ...line, quantity })) return quantity;
  }
  return 0;
}

/**
 * Checkout: reserve every line or nothing. Returns the items with reservedQuantity set.
 * Throws CheckoutError with a customer-safe message when something is not available.
 */
export async function reserveStockForCheckout(items = []) {
  const taken = [];
  try {
    const reserved = [];
    for (const item of items) {
      const line = toLine(item);
      if (!line) {
        reserved.push(item);
        continue;
      }
      if (!(await takeExact(line))) {
        const product = await Product.findById(line.productId).select('Name stockQuantity variants').lean();
        const variant = line.variantId ? product?.variants?.find((v) => v.id === line.variantId) : null;
        const left = Math.max(0, Number((variant || product)?.stockQuantity) || 0);
        const name = item.name || product?.Name || 'An item';
        throw new CheckoutError(
          left > 0
            ? `Only ${left} of "${name}" left in stock. Please reduce the quantity in your cart.`
            : `"${name}" is out of stock. Please remove it from your cart.`,
        );
      }
      taken.push(line);
      reserved.push({ ...item, reservedQuantity: line.quantity });
    }
    await refreshStockStatus(taken.map((l) => l.productId));
    return reserved;
  } catch (error) {
    await releaseReservedItems(taken.map((l) => ({ ...l, reservedQuantity: l.quantity })));
    throw error;
  }
}

/** Gives back stock reserved for items that never became an order. */
export async function releaseReservedItems(items = []) {
  const ids = [];
  for (const item of items) {
    const line = toLine(item);
    if (!line) continue;
    await addStock(line, Number(item.reservedQuantity) || 0);
    ids.push(line.productId);
  }
  await refreshStockStatus(ids);
}

/** Gives back everything an order is holding. Safe to call twice. */
export async function releaseOrderStock(orderId) {
  const order = await Order.findOneAndUpdate(
    { _id: orderId, inventoryAdjusted: true },
    { $set: { inventoryAdjusted: false, inventoryReleased: true } },
    { returnDocument: 'after' },
  ).lean();
  if (!order) return [];

  const ids = [];
  for (const item of order.items || []) {
    const line = toLine(item);
    if (!line) continue;
    // Orders saved before reservedQuantity existed took their full quantity.
    await addStock(line, item.reservedQuantity ?? line.quantity);
    ids.push(line.productId);
  }
  await refreshStockStatus(ids);
  return ids;
}

async function holdOrderStock(orderId, { publishing }) {
  // Old orders that never held stock are left alone: only a draft being published, or an
  // order whose stock was released earlier, may take stock now.
  const filter = { _id: orderId, inventoryAdjusted: { $ne: true } };
  if (!publishing) filter.inventoryReleased = true;
  const order = await Order.findOneAndUpdate(
    filter,
    { $set: { inventoryAdjusted: true, inventoryReleased: false } },
    { returnDocument: 'after' },
  ).lean();
  if (!order) return [];

  const ids = [];
  const update = {};
  for (const [index, item] of (order.items || []).entries()) {
    const line = toLine(item);
    if (!line) continue;
    update[`items.${index}.reservedQuantity`] = await takeAvailable(line);
    ids.push(line.productId);
  }
  if (ids.length > 0) await Order.updateOne({ _id: orderId }, { $set: update });
  await refreshStockStatus(ids);
  return ids;
}

/**
 * Call after any change to an order's status, draft flag, items or deleted flag.
 * Brings product stock in line with the order. Pass publishing: true when the order
 * was a draft before this change.
 */
export async function syncOrderStock(orderId, { publishing = false } = {}) {
  const order = await Order.findById(orderId).select('status isDraft isDeleted inventoryAdjusted').lean();
  if (!order) return [];
  if (!shouldOrderHoldStock(order)) return releaseOrderStock(orderId);
  if (order.inventoryAdjusted) return [];
  return holdOrderStock(orderId, { publishing });
}
