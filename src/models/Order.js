import mongoose from 'mongoose';
import { DEFAULT_ORDER_STATUS, normalizeOrderStatus, ORDER_STATUSES } from '@/features/order/order-status';
import { PAYMENT_METHOD_VALUES, PAYMENT_METHODS, PAYMENT_STATUS_VALUES, PAYMENT_STATUSES } from '@/features/order/order-payment';

const OrderSchema = new mongoose.Schema(
    {
        orderId: {
            type: String,
            required: true,
            unique: true,
        },
        idempotencyKey: {
            type: String,
            unique: true,
            sparse: true,
            index: true,
        },
        customerEmail: {
            type: String,
            required: false,
            lowercase: true,
        },
        // true when the order was placed without signing in. customerEmail is then only a
        // contact address and gives no account access (see lib/orderOwnership.js).
        isGuestOrder: {
            type: Boolean,
            required: false,
        },
        customerName: {
            type: String,
            required: [true, 'Customer name is required.'],
        },
        customerPhone: {
            type: String,
            required: false,
        },
        customerAddress: {
            type: String,
            required: false,
        },
        customerCity: {
            type: String,
            required: false,
        },
        landmark: {
            type: String,
            required: false,
        },
        // How the customer chose to pay at checkout. Older orders have no value here;
        // lib/payment.js infers it from paymentStatus when reading them.
        paymentMethod: {
            type: String,
            enum: PAYMENT_METHOD_VALUES,
            default: PAYMENT_METHODS.COD,
        },
        paymentStatus: {
            type: String,
            enum: PAYMENT_STATUS_VALUES,
            default: PAYMENT_STATUSES.COD,
        },
        weight: {
            type: Number,
            default: 2,
        },
        manualCodAmount: {
            type: Number,
            required: false,
        },
        itemType: {
            type: String,
            default: 'Mix',
        },
        orderQuantity: {
            type: Number,
            default: 1,
        },
        items: [
            {
                productId: { type: String },
                name: { type: String },
                price: { type: Number },
                packLabel: { type: String, default: '' },
                variantId: { type: String, default: '' },
                quantity: { type: Number, default: 1 },
                reservedQuantity: { type: Number },
                image: { type: String },
                isReviewed: { type: Boolean, default: false },
                sourcingVendors: [
                    {
                        vendorId: { type: String, default: '' },
                        name: { type: String, default: '' },
                        shopNumber: { type: String, default: '' },
                        phone: { type: String, default: '' },
                        whatsappNumber: { type: String, default: '' },
                        email: { type: String, default: '' },
                        address: { type: String, default: '' },
                        vendorProductName: { type: String, default: '' },
                        vendorPrice: { type: Number, default: null },
                    },
                ],
            },
        ],
        totalAmount: {
            type: Number,
            required: [true, 'Total amount is required.'],
        },
        isDraft: {
            type: Boolean,
            default: false,
        },
        inventoryAdjusted: {
            type: Boolean,
            default: false,
        },
        // true after the order gave its stock back (returned or deleted), see lib/inventory.js
        inventoryReleased: {
            type: Boolean,
            required: false,
        },
        orderType: {
            type: String,
            enum: ['Online', 'Admin'],
            default: 'Online',
            index: true,
        },
        sourceTag: {
            type: String,
            default: '',
            trim: true,
        },
        invoiceId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Invoice',
            default: null,
        },
        invoiceNumber: {
            type: String,
            default: '',
            trim: true,
        },
        status: {
            type: String,
            enum: ORDER_STATUSES,
            default: DEFAULT_ORDER_STATUS,
            set: normalizeOrderStatus,
        },
        statusHistory: [
            {
                status: { type: String, required: true },
                timestamp: { type: Date, default: Date.now }
            }
        ],
        courierName: {
            type: String,
            required: false,
        },
        trackingNumber: {
            type: String,
            required: false,
        },
        nocAccountId: {
            type: String,
            required: false,
            default: 'portal_1',
        },
        nocLabelUrl: {
            type: String,
            required: false,
            default: '',
        },
        courierBookingStatus: {
            type: String,
            enum: ['none', 'booked', 'failed', 'cancelled'],
            default: 'none',
        },
        courierBookingDate: {
            type: Date,
            default: null,
        },
        courierResponseDetails: {
            type: mongoose.Schema.Types.Mixed,
            default: null,
        },
        nocStatus: {
            type: String,
            required: false,
            default: '',
        },
        nocStatusTime: {
            type: String,
            required: false,
            default: '',
        },
        nocParcelNo: {
            type: String,
            required: false,
            default: '',
        },
        nocThirdPartyNo: {
            type: String,
            required: false,
            default: '',
        },
        nocRemarks: {
            type: String,
            required: false,
            default: '',
        },
        nocTrackingEvents: [
            {
                status: { type: String, required: true },
                remarks: { type: String, default: '' },
                dateTime: { type: String, default: '' },
                timestamp: { type: Number, default: 0 },
            }
        ],
        nocLastTrackedAt: {
            type: Date,
            default: null,
        },
        notes: {
            type: String,
            required: false,
        },
        secureToken: {
            type: String,
            required: false,
        },
        couponCode: {
            type: String,
            required: false,
        },
        discountAmount: {
            type: Number,
            default: 0,
        },
        shippingAmount: {
            type: Number,
            required: false,
        },
        taxAmount: {
            type: Number,
            default: 0,
            min: 0,
        },
        taxRatePercent: {
            type: Number,
            default: 0,
            min: 0,
        },
        refundedAmount: {
            type: Number,
            default: 0,
            min: 0,
        },
        refunds: [
            {
                amount: { type: Number, required: true, min: 0 },
                reason: { type: String, default: '', trim: true },
                method: { type: String, default: 'COD Adjustment', trim: true },
                notes: { type: String, default: '', trim: true },
                processedBy: { type: String, default: 'Staff', trim: true },
                createdAt: { type: Date, default: Date.now },
            },
        ],
        isDeleted: {
            type: Boolean,
            default: false,
            index: true,
        },
        deletedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

OrderSchema.index({ customerPhone: 1, createdAt: -1 });
OrderSchema.index({ isDeleted: 1, isDraft: 1, status: 1, createdAt: -1 });
OrderSchema.index({ isDeleted: 1, isDraft: 1, status: 1, paymentStatus: 1, createdAt: -1 });
OrderSchema.index({ isDeleted: 1, status: 1, createdAt: -1 });
OrderSchema.index({ isDeleted: 1, createdAt: -1 });
OrderSchema.index({ isDraft: 1, isDeleted: 1, createdAt: -1 });
OrderSchema.index({ createdAt: -1 });
OrderSchema.index({ status: 1, createdAt: -1 });
OrderSchema.index({ customerEmail: 1, createdAt: -1 });
OrderSchema.index({ secureToken: 1 });
OrderSchema.index({ trackingNumber: 1 });
OrderSchema.index({ nocParcelNo: 1 });
OrderSchema.index({ nocThirdPartyNo: 1 });
OrderSchema.index({ status: 1, customerEmail: 1, 'items.productId': 1, createdAt: -1 });
// TTL index: auto-purge trashed orders 50 days after deletion
OrderSchema.index({ deletedAt: 1 }, { expireAfterSeconds: 50 * 24 * 60 * 60, partialFilterExpression: { isDeleted: true } });

// Next.js hot reloading can keep old models in memory. 
// If the cached Order model doesn't have the updated status enum or missing fields, we must delete it to force re-registration.
const cachedOrder = mongoose.models.Order;
if (cachedOrder) {
    const cachedStatuses = cachedOrder.schema.path('status').options.enum || [];
    const hasExpectedStatuses =
        cachedStatuses.length === ORDER_STATUSES.length &&
        ORDER_STATUSES.every((status) => cachedStatuses.includes(status));
    const hasTracking = !!cachedOrder.schema.paths.trackingNumber;
    const hasNocFields = !!cachedOrder.schema.paths.nocLabelUrl;
    const hasNocAccountId = !!cachedOrder.schema.paths.nocAccountId;
    const hasOrderType = !!cachedOrder.schema.paths.orderType;
    const hasRefunds = !!cachedOrder.schema.paths.refundedAmount;
    const hasTax = !!cachedOrder.schema.paths.taxAmount;
    const hasPaymentMethod = !!cachedOrder.schema.paths.paymentMethod;
    const hasGuestFlag = !!cachedOrder.schema.paths.isGuestOrder;
    const hasStockFields = !!cachedOrder.schema.paths.inventoryReleased;
    
    if (!hasExpectedStatuses || !hasTracking || !hasNocFields || !hasNocAccountId || !hasOrderType || !hasRefunds || !hasTax || !hasPaymentMethod || !hasGuestFlag || !hasStockFields) {
        delete mongoose.models.Order;
    }
}

export default mongoose.models.Order || mongoose.model('Order', OrderSchema);
