'use server';

import { revalidatePath, updateTag } from 'next/cache';
import { getServerSession } from 'next-auth';

import { actionFailure } from '@/lib/actionFailure';
import mongooseConnect from '@/lib/mongooseConnect';
import Product from '@/models/Product';
import Vendor from '@/models/Vendor';
import { dashboardTags } from '@/features/dashboard/dashboard-cache';
import { productTags } from '@/features/product/product-cache';
import { authOptions } from '@/features/user/user-auth';
import { hasPermission } from '@/features/user/user-permissions';
import { normalizeVendorSnapshot, serializeVendor, serializeVendorProduct } from '@/features/vendor/vendor-queries';

/** The store never shows vendors, so its cached pages stay. The dashboard and the admin pages do. */
function refreshVendorLinks() {
  updateTag(dashboardTags.all);
  revalidatePath('/admin/products');
}

/** The refusal to return when this visitor may not change vendors, otherwise null. */
async function refuseVendorChange() {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, 'editProducts')) {
    return { success: false, error: 'Unauthorized Access' };
  }
  if (session?.user?.isDemo) {
    return { success: false, error: 'Demo Mode: Actions are disabled. You have read-only access.' };
  }
  return null;
}

export async function createVendorAction(body) {
  try {
    const refusal = await refuseVendorChange();
    if (refusal) return refusal;
    await mongooseConnect();

    if (!body || typeof body !== 'object') {
      return { success: false, error: 'Invalid request body.' };
    }
    const name = String(body?.name || '').trim();
    const shopNumber = String(body?.shopNumber || '').trim();
    const phone = String(body?.phone || '').trim();
    const whatsappNumber = String(body?.whatsappNumber || '').trim();
    const email = String(body?.email || '').trim().toLowerCase();
    const address = String(body?.address || '').trim();

    if (!name) {
      return { success: false, error: 'Vendor name is required.' };
    }

    const existingVendor = await Vendor.findOne({ name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }).lean();
    if (existingVendor) {
      return { success: false, error: 'A vendor with this name already exists.' };
    }

    const vendor = await Vendor.create({ name, shopNumber, phone, whatsappNumber, email, address });

    updateTag(dashboardTags.all);
    revalidatePath('/admin/settings');
    revalidatePath('/admin/products');

    return { success: true, data: serializeVendor(vendor.toObject()) };
  } catch (error) {
    return actionFailure(error, 'createVendorAction failed', 'Could not create the vendor. Please try again.');
  }
}

export async function updateVendorAction(vendorId, body) {
  try {
    const refusal = await refuseVendorChange();
    if (refusal) return refusal;
    await mongooseConnect();

    const id = String(vendorId);
    if (!body || typeof body !== 'object') {
      return { success: false, error: 'Invalid request body.' };
    }
    const name = String(body?.name || '').trim();
    const shopNumber = String(body?.shopNumber || '').trim();
    const phone = String(body?.phone || '').trim();
    const whatsappNumber = String(body?.whatsappNumber || '').trim();
    const email = String(body?.email || '').trim().toLowerCase();
    const address = String(body?.address || '').trim();

    if (!name) {
      return { success: false, error: 'Vendor name is required.' };
    }

    const vendor = await Vendor.findById(id);
    if (!vendor) {
      return { success: false, error: 'Vendor not found.' };
    }

    const duplicate = await Vendor.findOne({
      _id: { $ne: vendor._id },
      name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    }).lean();
    if (duplicate) {
      return { success: false, error: 'A vendor with this name already exists.' };
    }

    vendor.name = name;
    vendor.shopNumber = shopNumber;
    vendor.phone = phone;
    vendor.whatsappNumber = whatsappNumber;
    vendor.email = email;
    vendor.address = address;
    await vendor.save();

    await Product.updateMany(
      { 'vendors.vendorId': vendor._id },
      {
        $set: {
          'vendors.$[entry].name': vendor.name,
          'vendors.$[entry].shopNumber': vendor.shopNumber,
          'vendors.$[entry].phone': vendor.phone,
          'vendors.$[entry].whatsappNumber': vendor.whatsappNumber,
          'vendors.$[entry].email': vendor.email,
          'vendors.$[entry].address': vendor.address,
        },
      },
      {
        arrayFilters: [{ 'entry.vendorId': vendor._id }],
      }
    );

    updateTag(productTags.all);
    updateTag(dashboardTags.all);
    revalidatePath('/admin/settings');
    revalidatePath('/admin/products');

    return { success: true, data: serializeVendor(vendor.toObject()) };
  } catch (error) {
    return actionFailure(error, 'updateVendorAction failed', 'Could not save the vendor. Please try again.');
  }
}

export async function deleteVendorAction(vendorId) {
  try {
    const refusal = await refuseVendorChange();
    if (refusal) return refusal;
    await mongooseConnect();

    const id = String(vendorId);
    const vendor = await Vendor.findById(id).lean();
    if (!vendor) {
      return { success: false, error: 'Vendor not found.' };
    }

    await Product.updateMany(
      { 'vendors.vendorId': vendor._id },
      { $pull: { vendors: { vendorId: vendor._id } } }
    );
    await Vendor.findByIdAndDelete(id);

    updateTag(productTags.all);
    updateTag(dashboardTags.all);
    revalidatePath('/admin/settings');
    revalidatePath('/admin/products');

    return { success: true };
  } catch (error) {
    return actionFailure(error, 'deleteVendorAction failed', 'Could not delete the vendor. Please try again.');
  }
}

/** Links a product to a vendor, or updates the vendor's name and price for it. */
export async function linkVendorProductAction(vendorId, body) {
  try {
    const refusal = await refuseVendorChange();
    if (refusal) return refusal;
    await mongooseConnect();

    const id = String(vendorId);
    const activeVendor = await Vendor.findById(id);
    if (!activeVendor) {
      return { success: false, error: 'Vendor not found.' };
    }

    if (!body || typeof body !== 'object') {
      return { success: false, error: 'Invalid request body.' };
    }
    const productId = String(body?.productId || '').trim();
    if (!productId) {
      return { success: false, error: 'Product is required.' };
    }

    const product = await Product.findById(productId);
    if (!product) {
      return { success: false, error: 'Product not found.' };
    }

    const normalizedVendors = Array.isArray(product.vendors)
      ? product.vendors.map(normalizeVendorSnapshot).filter(Boolean)
      : [];

    const nextVendorEntry = {
      vendorId: activeVendor._id,
      name: activeVendor.name,
      shopNumber: activeVendor.shopNumber || '',
      phone: activeVendor.phone || '',
      whatsappNumber: activeVendor.whatsappNumber || '',
      email: activeVendor.email || '',
      address: activeVendor.address || '',
      vendorProductName: String(body?.vendorProductName || '').trim(),
      vendorPrice:
        body?.vendorPrice === '' || body?.vendorPrice === null || body?.vendorPrice === undefined
          ? null
          : Math.max(0, Number(body.vendorPrice) || 0),
    };

    const existingIndex = normalizedVendors.findIndex(
      (vendor) => String(vendor.vendorId || '') === String(activeVendor._id)
    );

    if (existingIndex >= 0) {
      normalizedVendors[existingIndex] = nextVendorEntry;
    } else {
      normalizedVendors.push(nextVendorEntry);
    }

    product.vendors = normalizedVendors;
    await product.save();
    refreshVendorLinks();

    return {
      success: true,
      data: JSON.parse(JSON.stringify(serializeVendorProduct(product.toObject(), activeVendor.toObject(), id))),
    };
  } catch (error) {
    return actionFailure(error, 'linkVendorProductAction failed', 'Could not link the product. Please try again.');
  }
}

export async function unlinkVendorProductAction(vendorId, body) {
  try {
    const refusal = await refuseVendorChange();
    if (refusal) return refusal;
    await mongooseConnect();

    const id = String(vendorId);
    const activeVendor = await Vendor.findById(id);
    if (!activeVendor) {
      return { success: false, error: 'Vendor not found.' };
    }

    if (!body || typeof body !== 'object') {
      return { success: false, error: 'Invalid request body.' };
    }
    const productId = String(body?.productId || '').trim();
    if (!productId) {
      return { success: false, error: 'Product is required.' };
    }

    const product = await Product.findById(productId);
    if (!product) {
      return { success: false, error: 'Product not found.' };
    }

    const normalizedVendors = Array.isArray(product.vendors)
      ? product.vendors.map(normalizeVendorSnapshot).filter(Boolean)
      : [];

    product.vendors = normalizedVendors.filter(
      (vendor) => String(vendor.vendorId || '') !== String(activeVendor._id)
    );
    await product.save();
    refreshVendorLinks();

    return {
      success: true,
      data: JSON.parse(JSON.stringify(serializeVendorProduct(product.toObject(), activeVendor.toObject(), id))),
    };
  } catch (error) {
    return actionFailure(error, 'unlinkVendorProductAction failed', 'Could not unlink the product. Please try again.');
  }
}
