import 'server-only';
import mongoose from 'mongoose';

import mongooseConnect from '@/lib/mongooseConnect';
import Product from '@/models/Product';
import Vendor from '@/models/Vendor';
import { normalizeProductImages } from '@/features/product/product-images';
import { escapeRegex } from '@/lib/escapeRegex';

function toTrimmedString(value = '') {
  return String(value || '').trim();
}

export function serializeVendor(vendor) {
  if (!vendor) return null;

  return {
    _id: vendor._id?.toString?.() || '',
    id: vendor._id?.toString?.() || '',
    name: toTrimmedString(vendor.name),
    shopNumber: toTrimmedString(vendor.shopNumber),
    phone: toTrimmedString(vendor.phone),
    whatsappNumber: toTrimmedString(vendor.whatsappNumber),
    email: toTrimmedString(vendor.email),
    address: toTrimmedString(vendor.address),
    createdAt: vendor.createdAt ? new Date(vendor.createdAt).toISOString() : null,
    updatedAt: vendor.updatedAt ? new Date(vendor.updatedAt).toISOString() : null,
  };
}

export async function getVendors() {
  await mongooseConnect();
  const vendors = await Vendor.find({}).sort({ name: 1, createdAt: -1 }).lean();
  return vendors.map(serializeVendor).filter(Boolean);
}

export function normalizeVendorSnapshot(entry) {
  if (!entry || typeof entry !== 'object') return null;

  const name = toTrimmedString(entry.name);
  if (!name) return null;

  const vendorId = entry.vendorId
    ? entry.vendorId.toString?.() || toTrimmedString(entry.vendorId)
    : '';

  return {
    vendorId,
    name,
    shopNumber: toTrimmedString(entry.shopNumber),
    phone: toTrimmedString(entry.phone),
    whatsappNumber: toTrimmedString(entry.whatsappNumber),
    email: toTrimmedString(entry.email),
    address: toTrimmedString(entry.address),
    vendorProductName: toTrimmedString(entry.vendorProductName),
    vendorPrice:
      entry.vendorPrice === '' || entry.vendorPrice === null || entry.vendorPrice === undefined
        ? null
        : Math.max(0, Number(entry.vendorPrice) || 0),
  };
}

export async function buildProductVendorSnapshots(input = []) {
  const rawEntries = (Array.isArray(input) ? input : [input])
    .map((entry) => {
      if (typeof entry === 'string') {
        return {
          vendorId: toTrimmedString(entry),
          vendorProductName: '',
          vendorPrice: null,
        };
      }

      if (entry && typeof entry === 'object') {
        return {
          vendorId: toTrimmedString(entry.vendorId || entry._id || entry.id),
          phone: toTrimmedString(entry.phone),
          whatsappNumber: toTrimmedString(entry.whatsappNumber),
          email: toTrimmedString(entry.email),
          address: toTrimmedString(entry.address),
          vendorProductName: toTrimmedString(entry.vendorProductName),
          vendorPrice:
            entry.vendorPrice === '' || entry.vendorPrice === null || entry.vendorPrice === undefined
              ? null
              : Math.max(0, Number(entry.vendorPrice) || 0),
        };
      }

      return null;
    })
    .filter(Boolean)
    .filter((entry) => mongoose.Types.ObjectId.isValid(entry.vendorId));

  const requestedIds = Array.from(new Set(rawEntries.map((entry) => entry.vendorId)));

  if (requestedIds.length === 0) {
    return [];
  }

  const vendors = await Vendor.find({ _id: { $in: requestedIds } }, 'name shopNumber phone whatsappNumber email address').lean();
  const vendorMap = new Map(vendors.map((vendor) => [vendor._id.toString(), vendor]));
  const entryMap = new Map(rawEntries.map((entry) => [entry.vendorId, entry]));

  return requestedIds
    .map((id) => {
      const vendor = vendorMap.get(id);
      const rawEntry = entryMap.get(id);
      if (!vendor) return null;

      return {
        vendorId: vendor._id,
        name: toTrimmedString(vendor.name),
        shopNumber: toTrimmedString(vendor.shopNumber),
        phone: toTrimmedString(vendor.phone),
        whatsappNumber: toTrimmedString(vendor.whatsappNumber),
        email: toTrimmedString(vendor.email),
        address: toTrimmedString(vendor.address),
        vendorProductName: toTrimmedString(rawEntry?.vendorProductName),
        vendorPrice:
          rawEntry?.vendorPrice === null || rawEntry?.vendorPrice === undefined
            ? null
            : Math.max(0, Number(rawEntry.vendorPrice) || 0),
      };
    })
    .filter(Boolean);
}

function buildVendorEntry(normalizedVendors, activeVendor, id) {
  return (
    normalizedVendors.find((vendor) => String(vendor.vendorId || '') === String(id)) ||
    normalizedVendors.find(
      (vendor) =>
        String(vendor.name || '').trim().toLowerCase() === String(activeVendor.name || '').trim().toLowerCase() &&
        String(vendor.shopNumber || '').trim() === String(activeVendor.shopNumber || '').trim()
    ) ||
    normalizedVendors.find(
      (vendor) =>
        String(vendor.name || '').trim().toLowerCase() === String(activeVendor.name || '').trim().toLowerCase()
    ) ||
    null
  );
}

/** A product as the vendor screens show it, with this vendor's own entry picked out. */
export function serializeVendorProduct(product, activeVendor, vendorId) {
  const normalizedVendors = Array.isArray(product.vendors)
    ? product.vendors.map(normalizeVendorSnapshot).filter(Boolean)
    : [];

  return {
    _id: product._id.toString(),
    id: product.slug || product._id.toString(),
    slug: product.slug || product._id.toString(),
    Name: product.Name,
    StockStatus: product.StockStatus || 'Out of Stock',
    showOnStore: product.showOnStore !== false,
    Images: normalizeProductImages(product.Images),
    vendors: normalizedVendors,
    vendorEntry: buildVendorEntry(normalizedVendors, activeVendor, vendorId),
  };
}

const VENDOR_PRODUCT_FIELDS = 'Name slug StockStatus Images showOnStore vendors';

/**
 * Products linked to a vendor or, with mode 'available', store products matching the search.
 * Returns null when the vendor does not exist.
 */
export async function getVendorProducts(vendorId, { mode = '', search = '' } = {}) {
  await mongooseConnect();
  const activeVendor = await Vendor.findById(vendorId).lean();
  if (!activeVendor) return null;

  if (mode === 'available') {
    if (!search) return [];

    const products = await Product.find({
      showOnStore: true,
      Name: new RegExp(escapeRegex(search), 'i'),
    })
      .select(VENDOR_PRODUCT_FIELDS)
      .sort({ updatedAt: -1, Name: 1 })
      .limit(20)
      .lean();

    return products.map((product) => {
      const serialized = serializeVendorProduct(product, activeVendor, vendorId);
      return {
        ...serialized,
        alreadyLinked: Boolean(serialized.vendorEntry),
      };
    });
  }

  const products = await Product.find({ 'vendors.vendorId': vendorId })
    .select(VENDOR_PRODUCT_FIELDS)
    .sort({ Name: 1 })
    .lean();

  return products.map((product) => serializeVendorProduct(product, activeVendor, vendorId));
}

/** Products of any vendor, matched by product, vendor or vendor product name. */
export async function searchVendorProducts(search) {
  if (search.length < 2) return [];
  await mongooseConnect();

  const searchRegex = new RegExp(escapeRegex(search), 'i');
  const products = await Product.find({
    vendors: { $exists: true, $ne: [] },
    $or: [{ Name: searchRegex }, { 'vendors.name': searchRegex }, { 'vendors.vendorProductName': searchRegex }],
  })
    .select(VENDOR_PRODUCT_FIELDS)
    .sort({ updatedAt: -1, Name: 1 })
    .limit(25)
    .lean();

  return products.map((product) => ({
    _id: product._id.toString(),
    slug: product.slug || product._id.toString(),
    Name: product.Name,
    StockStatus: product.StockStatus || 'Out of Stock',
    showOnStore: product.showOnStore !== false,
    Images: normalizeProductImages(product.Images),
    vendors: Array.isArray(product.vendors)
      ? product.vendors.map(normalizeVendorSnapshot).filter(Boolean)
      : [],
  }));
}
