import mongoose from 'mongoose';

const ProductImageSchema = new mongoose.Schema(
    {
        url: {
            type: String,
            required: true,
            trim: true,
        },
        blurDataURL: {
            type: String,
            default: '',
        },
        publicId: {
            type: String,
            default: '',
            trim: true,
        },
    },
    {
        _id: false,
    }
);

const PackOptionSchema = new mongoose.Schema(
    {
        label: {
            type: String,
            required: true,
            trim: true,
        },
        price: {
            type: Number,
            required: true,
            min: 0,
        },
    },
    {
        _id: false,
    }
);

const ProductVariantSchema = new mongoose.Schema(
    {
        id: {
            type: String,
            required: true,
            trim: true,
        },
        name: {
            type: String,
            required: true,
            trim: true,
        },
        options: {
            type: Map,
            of: String,
            default: {},
        },
        price: {
            type: Number,
            required: true,
            min: 0,
        },
        compareAtPrice: {
            type: Number,
            default: null,
            min: 0,
        },
        stockQuantity: {
            type: Number,
            default: 0,
            min: 0,
        },
        sku: {
            type: String,
            default: '',
            trim: true,
        },
    },
    {
        _id: false,
    }
);

const ProductVendorSchema = new mongoose.Schema(
    {
        vendorId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Vendor',
            required: false,
        },
        name: {
            type: String,
            required: true,
            trim: true,
        },
        shopNumber: {
            type: String,
            default: '',
            trim: true,
        },
        phone: {
            type: String,
            default: '',
            trim: true,
        },
        whatsappNumber: {
            type: String,
            default: '',
            trim: true,
        },
        email: {
            type: String,
            default: '',
            trim: true,
            lowercase: true,
        },
        address: {
            type: String,
            default: '',
            trim: true,
        },
        vendorProductName: {
            type: String,
            default: '',
            trim: true,
        },
        vendorPrice: {
            type: Number,
            default: null,
            min: 0,
        },
    },
    {
        _id: false,
    }
);

const ProductSchema = new mongoose.Schema(
    {
        Name: {
            type: String,
            required: [true, 'Please provide a name for this product.'],
            maxlength: [200, 'Name cannot be more than 200 characters'],
        },
        Description: {
            type: String,
            required: false,
        },
        shortDescription: {
            type: String,
            trim: true,
            default: '',
        },
        seoTitle: {
            type: String,
            trim: true,
            maxlength: [70, 'SEO title cannot be more than 70 characters'],
            default: '',
        },
        seoDescription: {
            type: String,
            trim: true,
            maxlength: [320, 'SEO description cannot be more than 320 characters'],
            default: '',
        },
        seoKeywords: {
            type: String,
            trim: true,
            maxlength: [250, 'SEO keywords cannot be more than 250 characters'],
            default: '',
        },
        seoCanonicalUrl: {
            type: String,
            trim: true,
            default: '',
        },
        seoOgTitle: {
            type: String,
            trim: true,
            maxlength: [100, 'OG title cannot be more than 100 characters'],
            default: '',
        },
        seoOgDescription: {
            type: String,
            trim: true,
            maxlength: [350, 'OG description cannot be more than 350 characters'],
            default: '',
        },
        seoOgImage: {
            type: String,
            trim: true,
            default: '',
        },
        seoOgImageRatio: {
            type: String,
            enum: ['1.91:1', '1:1'],
            default: '1.91:1',
        },
        seoOgImageFit: {
            type: String,
            enum: ['cover', 'contain'],
            default: 'cover',
        },
        Price: {
            type: Number,
            required: [true, 'Please provide a price.'],
        },
        compareAtPrice: {
            type: Number,
            default: null,
            min: 0,
        },
        Images: {
            type: [ProductImageSchema],
            default: []
        },
        Category: {
            type: [{
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Category',
            }],
            required: [true, 'Please provide at least one category.'],
            default: [],
        },
        vendors: {
            type: [ProductVendorSchema],
            default: [],
        },
        packOptions: {
            type: [PackOptionSchema],
            default: [],
        },
        variants: {
            type: [ProductVariantSchema],
            default: [],
        },
        stockQuantity: {
            type: Number,
            default: 0,
            min: 0,
        },
        StockStatus: {
            type: String,
            enum: ['In Stock', 'Out of Stock'], // Only allow these two values
            default: 'In Stock',
        },
        slug: {
            type: String,
            required: false,
            unique: true,
        },
        showOnStore: {
            type: Boolean,
            default: true
        },
        discountPercentage: {
            type: Number,
            default: 0,
            min: 0,
            max: 100,
        },
        isDiscounted: {
            type: Boolean,
            default: false,
        },
        discountedPrice: {
            type: Number,
            default: null,
        },
        discountType: {
            type: String,
            enum: ['none', 'no-time', 'time-based'],
            default: 'none',
        },
        discountEndsAt: {
            type: Date,
            default: null,
        },
        isNewArrival: {
            type: Boolean,
            default: false,
        },
        isBestSelling: {
            type: Boolean,
            default: false,
        },
        isFeatured: {
            type: Boolean,
            default: false,
        },
        isFreeDelivery: {
            type: Boolean,
            default: false,
        },
        featuredPriority: {
            type: Number,
            default: 0,
        },
        bulletPoints: {
            type: [String],
            default: [],
        },
        specifications: {
            type: [
                {
                    name: { type: String, trim: true },
                    value: { type: String, trim: true },
                }
            ],
            default: [],
        },
        tags: {
            type: [String],
            default: [],
        },
        primaryTag: {
            type: String,
            default: '',
        },
    },
    {
        timestamps: true,
    }
);

ProductSchema.index({ Category: 1 });
ProductSchema.index({ showOnStore: 1, createdAt: -1 });
ProductSchema.index({ showOnStore: 1, Category: 1, createdAt: -1 });
ProductSchema.index({ showOnStore: 1, slug: 1 });
ProductSchema.index({ showOnStore: 1, isDiscounted: 1, createdAt: -1 });
ProductSchema.index({ showOnStore: 1, discountType: 1, discountEndsAt: 1 });
ProductSchema.index({ showOnStore: 1, isNewArrival: 1, createdAt: -1 });
ProductSchema.index({ showOnStore: 1, isBestSelling: 1, createdAt: -1 });
ProductSchema.index({ showOnStore: 1, isFeatured: 1, featuredPriority: -1, createdAt: -1 });
ProductSchema.index({ showOnStore: 1, isFreeDelivery: 1, createdAt: -1 });
ProductSchema.index({ showOnStore: 1, Price: 1, createdAt: -1 });
ProductSchema.index({ showOnStore: 1, Price: -1, createdAt: -1 });
ProductSchema.index({ showOnStore: 1, stockQuantity: 1 });
ProductSchema.index({ 'vendors.name': 1 });
ProductSchema.index({ 'vendors.vendorId': 1 });

const cachedProduct = mongoose.models.Product;
if (
    cachedProduct &&
    (
        !cachedProduct.schema.path('compareAtPrice') ||
        !cachedProduct.schema.path('bulletPoints') ||
        !cachedProduct.schema.path('specifications') ||
        !cachedProduct.schema.path('vendors') ||
        !cachedProduct.schema.path('vendors').schema?.path('vendorProductName') ||
        !cachedProduct.schema.path('vendors').schema?.path('vendorPrice') ||
        !cachedProduct.schema.path('vendors').schema?.path('phone') ||
        !cachedProduct.schema.path('vendors').schema?.path('whatsappNumber') ||
        !cachedProduct.schema.path('vendors').schema?.path('email') ||
        !cachedProduct.schema.path('vendors').schema?.path('address') ||
        !cachedProduct.schema.path('packOptions') ||
        !cachedProduct.schema.path('variants') ||
        !cachedProduct.schema.path('tags') ||
        !cachedProduct.schema.path('primaryTag') ||
        !cachedProduct.schema.path('isFeatured') ||
        !cachedProduct.schema.path('isFreeDelivery') ||
        !cachedProduct.schema.path('featuredPriority') ||
        !cachedProduct.schema.path('discountType') ||
        !cachedProduct.schema.path('discountEndsAt')
    )
) {
    delete mongoose.models.Product;
}

export default mongoose.models.Product || mongoose.model('Product', ProductSchema);
