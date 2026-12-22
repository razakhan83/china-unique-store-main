import { hasPermission } from '@/lib/permissions';
import { revalidateTag, revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import mongoose from 'mongoose';
import { authOptions } from '@/lib/auth';

import mongooseConnect from '@/lib/mongooseConnect';
import Category from '@/models/Category';
import Product from '@/models/Product';
import { getProductCategories } from '@/lib/productCategories';
import { normalizeProductImages } from '@/lib/productImages';
import { ensureProductImagesBlur } from '@/lib/serverImageBlur';
import { formatSeoKeywords } from '@/lib/seoKeywords';
import { buildProductVendorSnapshots, normalizeVendorSnapshot } from '@/lib/vendors';
import { normalizeDiscountInput } from '@/lib/discount';

function triggerProductRevalidations(product, previousSlug = null) {
    revalidateTag('products', { expire: 0 });
    if (previousSlug) {
        revalidateTag(`product-${previousSlug}`, { expire: 0 });
        revalidatePath(`/products/${previousSlug}`);
    }
    if (product?.slug) {
        revalidateTag(`product-${product.slug}`, { expire: 0 });
        revalidatePath(`/products/${product.slug}`);
    }
    if (product?._id) {
        revalidateTag(`product-${product._id.toString()}`, { expire: 0 });
        revalidatePath(`/products/${product._id.toString()}`);
    }
    revalidateTag('admin-dashboard', { expire: 0 });
        revalidateTag('home-page-v3', { expire: 0 });
revalidateTag('home-sections', { expire: 0 });
    
    // Also revalidate generic paths just in case
    revalidatePath('/admin/products');
    revalidatePath('/products');
    revalidatePath('/');
}

export function resolveProductQuery(id) {
    const rawId = String(id || '').trim();
    if (!rawId) return { _id: null };

    let decoded = rawId;
    try {
        decoded = decodeURIComponent(rawId).trim();
    } catch {}

    const hyphenCandidate = decoded.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-');
    const candidates = Array.from(new Set([rawId, decoded, rawId.toLowerCase(), decoded.toLowerCase(), hyphenCandidate])).filter(Boolean);

    const validObjectIds = candidates
        .filter((val) => mongoose.Types.ObjectId.isValid(val) && val.length === 24 && String(new mongoose.Types.ObjectId(val)) === val)
        .map((val) => new mongoose.Types.ObjectId(val));

    if (validObjectIds.length > 0) {
        return {
            $or: [
                { _id: { $in: validObjectIds } },
                { slug: { $in: candidates } }
            ]
        };
    }

    return { slug: { $in: candidates } };
}

export async function GET(_request, { params }) {
    try {
        await mongooseConnect();

        const { id } = await params;
        const query = resolveProductQuery(id);
        let product = await Product.findOne(query)
            .select('Name Description shortDescription bulletPoints specifications seoTitle seoDescription seoKeywords seoCanonicalUrl seoOgTitle seoOgDescription seoOgImage seoOgImageRatio seoOgImageFit Price compareAtPrice Images Category StockStatus slug showOnStore createdAt updatedAt stockQuantity discountPercentage isDiscounted discountedPrice isNewArrival isBestSelling isFeatured isFreeDelivery featuredPriority packOptions variants tags primaryTag')
            .populate({ path: 'Category', select: 'name slug bgColor' })
            .lean();

        if (!product && typeof id === 'string' && id.trim()) {
            const escaped = id.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            product = await Product.findOne({ slug: { $regex: new RegExp(`^${escaped}$`, 'i') } })
                .select('Name Description shortDescription bulletPoints specifications seoTitle seoDescription seoKeywords seoCanonicalUrl seoOgTitle seoOgDescription seoOgImage seoOgImageRatio seoOgImageFit Price compareAtPrice Images Category StockStatus slug showOnStore createdAt updatedAt stockQuantity discountPercentage isDiscounted discountedPrice isNewArrival isBestSelling isFeatured isFreeDelivery featuredPriority packOptions variants tags primaryTag')
                .populate({ path: 'Category', select: 'name slug bgColor' })
                .lean();
        }

        if (!product) {
            return NextResponse.json({ success: false, message: 'Product not found' }, { status: 404 });
        }

        const { Image, ImageURL, vendors, ...safeProduct } = product;

        return NextResponse.json({
            success: true,
            data: {
                ...safeProduct,
                _id: safeProduct._id.toString(),
                id: safeProduct.slug || safeProduct._id.toString(),
                Category: getProductCategories(safeProduct),
                Images: normalizeProductImages(safeProduct.Images),
            },
        });
    } catch (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

export async function PUT(request, { params }) {
    try {
        const session = await getServerSession(authOptions);
        if (!hasPermission(session, 'editProducts')) {
            return NextResponse.json({ success: false, message: 'Unauthorized Access' }, { status: 401 });
        }
        if (session.user?.isDemo) {
            return NextResponse.json({ success: false, message: 'Demo Mode: Actions are disabled. You have read-only access.' }, { status: 403 });
        }

        await mongooseConnect();

        const { id } = await params;
        const body = await request.json();
        const query = resolveProductQuery(id);
        const existingProduct = await Product.findOne(query);

        if (!existingProduct) {
            return NextResponse.json({ success: false, message: 'Product not found' }, { status: 404 });
        }

        if (Object.keys(body).length === 1 && Object.prototype.hasOwnProperty.call(body, 'showOnStore')) {
            existingProduct.showOnStore = body.showOnStore === true || body.showOnStore === 'true';
            await existingProduct.save();
            triggerProductRevalidations(existingProduct);
            return NextResponse.json({
                success: true,
                data: {
                    _id: existingProduct._id.toString(),
                    showOnStore: existingProduct.showOnStore,
                }
            });
        }

        if (Object.keys(body).length > 1) {
            if (!body.Name || !body.Price) {
                return NextResponse.json({ success: false, message: 'Please provide Name and Price' }, { status: 400 });
            }
            if (!body.Images || !Array.isArray(body.Images) || body.Images.length === 0) {
                return NextResponse.json({ success: false, message: 'Please provide at least one product image' }, { status: 400 });
            }
        }

        const categoryInput = Array.isArray(body.Category)
            ? body.Category
            : [body.Category].filter(Boolean);
        const categories = await Category.find({ _id: { $in: categoryInput } }, '_id').lean();
        const validCategoryIdSet = new Set(categories.map((category) => category._id.toString()));
        const categoryArray = categoryInput.filter((id) => validCategoryIdSet.has(String(id)));

        if (categoryArray.length === 0) {
            return NextResponse.json({ success: false, message: 'Please provide valid categories' }, { status: 400 });
        }

        const normalizedImages = await ensureProductImagesBlur(normalizeProductImages(body.Images));
        const normalizedVendors = await buildProductVendorSnapshots(body.vendors);
        const previousSlug = existingProduct.slug;
        const normalizedCompareAtPrice = body.compareAtPrice === '' || body.compareAtPrice == null
            ? null
            : Number(body.compareAtPrice);

        existingProduct.Name = body.Name;
        existingProduct.Description = body.Description;
        existingProduct.shortDescription = typeof body.shortDescription === 'string' ? body.shortDescription.trim() : '';
        existingProduct.seoTitle = typeof body.seoTitle === 'string' ? body.seoTitle.trim() : '';
        existingProduct.seoDescription = typeof body.seoDescription === 'string' ? body.seoDescription.trim() : '';
        existingProduct.seoKeywords = formatSeoKeywords(body.seoKeywords);
        existingProduct.seoCanonicalUrl = typeof body.seoCanonicalUrl === 'string' ? body.seoCanonicalUrl.trim() : '';
        existingProduct.seoOgTitle = typeof body.seoOgTitle === 'string' ? body.seoOgTitle.trim() : '';
        existingProduct.seoOgDescription = typeof body.seoOgDescription === 'string' ? body.seoOgDescription.trim() : '';
        existingProduct.seoOgImage = typeof body.seoOgImage === 'string' && !body.seoOgImage.startsWith('data:') ? body.seoOgImage.trim() : '';
        existingProduct.seoOgImageRatio = body.seoOgImageRatio === '1:1' ? '1:1' : '1.91:1';
        existingProduct.seoOgImageFit = body.seoOgImageFit === 'contain' ? 'contain' : 'cover';
        existingProduct.Price = Number(body.Price);
        existingProduct.compareAtPrice = Number.isFinite(normalizedCompareAtPrice) ? normalizedCompareAtPrice : null;
        existingProduct.Images = normalizedImages;
        existingProduct.Category = categoryArray;
        existingProduct.vendors = normalizedVendors;
        existingProduct.packOptions = Array.isArray(body.packOptions) ? body.packOptions : [];
        existingProduct.variants = Array.isArray(body.variants) ? body.variants : [];
        existingProduct.set('tags', Array.isArray(body.tags) ? body.tags : [], { strict: false });
        existingProduct.set('primaryTag', body.primaryTag || '', { strict: false });
        existingProduct.set('bulletPoints', Array.isArray(body.bulletPoints) ? body.bulletPoints : [], { strict: false });
        existingProduct.set('specifications', Array.isArray(body.specifications) ? body.specifications : [], { strict: false });
        // existingProduct.StockStatus is intentionally left alone here; handled by the Admin toggle.
        existingProduct.showOnStore = body.showOnStore !== false && body.showOnStore !== 'false';
        
        // Marketing flags & delivery
        existingProduct.isNewArrival = body.isNewArrival === true || body.isNewArrival === 'true';
        existingProduct.isBestSelling = body.isBestSelling === true || body.isBestSelling === 'true';
        existingProduct.isFeatured = body.isFeatured === true || body.isFeatured === 'true';
        if (body.isFreeDelivery !== undefined) {
            existingProduct.isFreeDelivery = body.isFreeDelivery === true || body.isFreeDelivery === 'true';
        }
        if (body.featuredPriority !== undefined) {
            existingProduct.featuredPriority = Number(body.featuredPriority) || 0;
        }

        const discountInput = normalizeDiscountInput({
            price: existingProduct.Price,
            discountPercentage: body.discountPercentage,
            discountType: body.discountType,
            discountEndsAt: body.discountEndsAt,
        });
        if (discountInput.error) {
            return NextResponse.json({ success: false, message: discountInput.error }, { status: 400 });
        }
        existingProduct.discountPercentage = discountInput.discountPercentage;
        existingProduct.isDiscounted = discountInput.isDiscounted;
        existingProduct.discountedPrice = discountInput.discountedPrice;
        existingProduct.discountType = discountInput.discountType;
        existingProduct.discountEndsAt = discountInput.discountEndsAt;

        await existingProduct.save();
        await existingProduct.populate({ path: 'Category', select: 'name slug bgColor' });
        triggerProductRevalidations(existingProduct, previousSlug);

        return NextResponse.json({
            success: true,
            data: {
                ...existingProduct.toObject(),
                _id: existingProduct._id.toString(),
                id: existingProduct.slug || existingProduct._id.toString(),
                Category: getProductCategories(existingProduct.toObject()),
                Images: normalizeProductImages(existingProduct.Images),
                vendors: Array.isArray(existingProduct.vendors)
                    ? existingProduct.vendors.map(normalizeVendorSnapshot).filter(Boolean)
                    : [],
            },
        });
    } catch (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

// PATCH — discount-only update (dedicated endpoint, no full product reload needed)
export async function PATCH(request, { params }) {
    try {
        const session = await getServerSession(authOptions);
        if (!hasPermission(session, 'editProducts')) {
            return NextResponse.json({ success: false, message: 'Unauthorized Access' }, { status: 401 });
        }
        if (session.user?.isDemo) {
            return NextResponse.json({ success: false, message: 'Demo Mode: Actions are disabled. You have read-only access.' }, { status: 403 });
        }

        await mongooseConnect();

        const { id } = await params;
        const body = await request.json();
        const query = resolveProductQuery(id);

        if (body.stockQuantity !== undefined) {
            const nextQuantity = Math.max(0, Number(body.stockQuantity) || 0);
            const nextStatus = body.StockStatus === 'In Stock' || body.StockStatus === 'Out of Stock'
                ? body.StockStatus
                : nextQuantity > 0
                    ? 'In Stock'
                    : 'Out of Stock';

            const updatedProduct = await Product.findOneAndUpdate(
                query,
                { $set: { stockQuantity: nextQuantity, StockStatus: nextStatus } },
                { new: true, runValidators: false, strict: false }
            ).lean();

            if (!updatedProduct) {
                return NextResponse.json({ success: false, message: 'Product not found' }, { status: 404 });
            }

            triggerProductRevalidations(updatedProduct);

            return NextResponse.json({
                success: true,
                data: {
                    _id: updatedProduct._id.toString(),
                    stockQuantity: Number(updatedProduct.stockQuantity || 0),
                    StockStatus: updatedProduct.StockStatus,
                },
            });
        }

        // Handle StockStatus toggle
        if (body.StockStatus !== undefined) {
            const updatedProduct = await Product.findOneAndUpdate(
                query,
                { $set: { StockStatus: body.StockStatus } },
                { new: true, runValidators: false, strict: false }
            ).lean();

            if (!updatedProduct) {
                return NextResponse.json({ success: false, message: 'Product not found' }, { status: 404 });
            }

            revalidateTag('products', { expire: 0 });
            if (updatedProduct.slug) {
                revalidateTag(`product-${updatedProduct.slug}`, { expire: 0 });
                revalidatePath(`/products/${updatedProduct.slug}`);
            }
            revalidateTag(`product-${updatedProduct._id.toString()}`, { expire: 0 });
            revalidatePath(`/products/${updatedProduct._id.toString()}`);
            revalidateTag('admin-dashboard', { expire: 0 });
            revalidateTag('home-sections', { expire: 0 });
            revalidatePath('/admin/products');
            revalidatePath('/products');
            revalidatePath('/');

            return NextResponse.json({
                success: true,
                data: {
                    _id: updatedProduct._id.toString(),
                    StockStatus: updatedProduct.StockStatus,
                    stockQuantity: Number(updatedProduct.stockQuantity || 0),
                },
            });
        }

        // Handle Marketing flags toggle
        if (body.isNewArrival !== undefined || body.isBestSelling !== undefined || body.isFeatured !== undefined || body.featuredPriority !== undefined) {
            const updateFields = {};
            if (body.isNewArrival !== undefined) updateFields.isNewArrival = body.isNewArrival === true || body.isNewArrival === 'true';
            if (body.isBestSelling !== undefined) updateFields.isBestSelling = body.isBestSelling === true || body.isBestSelling === 'true';
            if (body.isFeatured !== undefined) updateFields.isFeatured = body.isFeatured === true || body.isFeatured === 'true';
            if (body.featuredPriority !== undefined) updateFields.featuredPriority = Number(body.featuredPriority) || 0;

            const updatedProduct = await Product.findOneAndUpdate(
                query,
                { $set: updateFields },
                { new: true, runValidators: false, strict: false }
            ).lean();

            if (!updatedProduct) {
                return NextResponse.json({ success: false, message: 'Product not found' }, { status: 404 });
            }

            triggerProductRevalidations(updatedProduct);

            return NextResponse.json({
                success: true,
                data: {
                    _id: updatedProduct._id.toString(),
                    isNewArrival: updatedProduct.isNewArrival,
                    isBestSelling: updatedProduct.isBestSelling,
                    isFeatured: updatedProduct.isFeatured,
                    featuredPriority: updatedProduct.featuredPriority,
                },
            });
        }

        const existing = await Product.findOne(query).select('Price slug Name').lean();
        if (!existing) {
            return NextResponse.json({ success: false, message: 'Product not found' }, { status: 404 });
        }

        const discountInput = normalizeDiscountInput({
            price: existing.Price,
            discountPercentage: body.discountPercentage,
            discountType: body.discountType,
            discountEndsAt: body.discountEndsAt,
        });
        if (discountInput.error) {
            return NextResponse.json({ success: false, message: discountInput.error }, { status: 400 });
        }

        const updatedProduct = await Product.findOneAndUpdate(
            query,
            { $set: {
                discountPercentage: discountInput.discountPercentage,
                isDiscounted: discountInput.isDiscounted,
                discountedPrice: discountInput.discountedPrice,
                discountType: discountInput.discountType,
                discountEndsAt: discountInput.discountEndsAt,
            } },
            { new: true, runValidators: false, strict: false }
        ).lean();

        if (!updatedProduct) {
            return NextResponse.json({ success: false, message: 'Product not found' }, { status: 404 });
        }

        // Hard-flush all caches so the storefront reflects changes immediately
        triggerProductRevalidations(updatedProduct);

        return NextResponse.json({
            success: true,
            data: {
                _id: updatedProduct._id.toString(),
                discountPercentage: updatedProduct.discountPercentage,
                isDiscounted: updatedProduct.isDiscounted,
                discountedPrice: updatedProduct.discountedPrice ?? null,
            },
        });
    } catch (error) {
        console.error('[PATCH discount] Error:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

// DELETE a product by ID - Protected Admin Route
export async function DELETE(_request, { params }) {
    try {
        const session = await getServerSession(authOptions);
        if (!hasPermission(session, 'editProducts')) {
            return NextResponse.json({ success: false, message: 'Unauthorized Access' }, { status: 401 });
        }
        if (session.user?.isDemo) {
            return NextResponse.json({ success: false, message: 'Demo Mode: Actions are disabled. You have read-only access.' }, { status: 403 });
        }

        await mongooseConnect();

        const { id } = await params;
        const query = resolveProductQuery(id);
        const deletedProduct = await Product.findOneAndDelete(query);

        if (!deletedProduct) {
            return NextResponse.json({ success: false, message: 'Product not found' }, { status: 404 });
        }

        triggerProductRevalidations(deletedProduct);

        return NextResponse.json({ success: true, message: 'Product deleted successfully' });
    } catch (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
