'use server';

import { orderTags } from '@/features/order/order-cache';
import { dashboardTags } from '@/features/dashboard/dashboard-cache';
import { productTags } from '@/features/product/product-cache';
import { revalidatePath, updateTag } from 'next/cache';
import { cookies, headers } from 'next/headers';
import { after } from 'next/server';
import { z } from 'zod';

import { getConfiguredAdminEmails, normalizeEmail, normalizePhone, getPhoneRegex } from '@/features/user/user-admin-emails';
import { authOptions } from '@/features/user/user-auth';
import mongooseConnect from '@/lib/mongooseConnect';
import { submitOrderSchema, draftOrderSchema, updateOrderSchema, trackGuestOrderSchema, linkOrdersSchema } from '@/lib/validation';
import { buildOrderItemsWithSourcing, calculateOrderTotal, CheckoutError } from '@/features/order/order-fulfillment';
import { ExpectedError } from '@/features/order/order-errors';
import { saveOrderWithStock, withStockTransaction, reserveStockForCheckout, syncOrderStock } from '@/features/order/order-inventory';
import { takeNextInvoiceNumber } from '@/features/invoice/invoice-number';
import { requireApiAdmin } from '@/features/user/user-guards';
import { checkRateLimit } from '@/lib/rateLimit';
import { getResendClient } from '@/lib/email';
import { sendOrderDeliveredEmail } from '@/features/order/order-delivered-email';
import { BANK_PENDING_MESSAGE, getCodAmount, getInitialPaymentStatus, getPaymentMethodLabel, isBankPaymentPending, PAYMENT_METHODS, PAYMENT_STATUSES, resolvePaymentMethod } from '@/features/order/order-payment';
import { bookNocParcels, NOC_PORTALS, trackNocParcel } from '@/features/order/order-courier';
import { calculateCheckoutPricing } from '@/features/order/order-checkout-pricing';
import { validateCouponLogic } from '@/features/coupon/coupon-validation';
import { getAccountOrderFilter, getPhoneClaimFilter, GUEST_ORDERS_COOKIE, GUEST_COOKIE_MAX_AGE, encodeGuestOrderIds, parseGuestOrderIds } from '@/features/order/order-ownership';
import { getStoreSettings } from '@/features/settings/settings-queries';
import { DEFAULT_ORDER_STATUS, getOrderStatusQueryValue, isValidOrderStatus, normalizeOrderStatus, transitionError } from '@/features/order/order-status';
import { getSiteUrlFromHeaders } from '@/lib/siteUrl';
import { formatFullDateTime } from '@/lib/timeAgo';
import { createWhatsAppUrl } from '@/lib/whatsapp';
import { sendPurchaseTrackingEvents } from '@/features/analytics/analytics-server-tracking';
import { generateOrderEmailHtml, generateCustomerOrderConfirmationHtml, generateCustomerOrderDeliveredHtml, getEmailBranding } from '@/features/order/order-email-templates';
import { getEmailInlineAttachments } from '@/lib/emailInlineAssets';
import { getServerSession } from 'next-auth';
import { SITE_NAME } from '@/lib/siteSeo';

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * The answer for a caught error. Messages written for the user are returned as they are;
 * anything else is logged and replaced by `message`. Call it outside a transaction only,
 * because a transaction must see the error to roll back.
 */
function toFailure(error, context, message) {
  if (error?.digest?.startsWith('NEXT_')) throw error; // redirect() and notFound()
  if (error instanceof ExpectedError || error instanceof CheckoutError) {
    return { success: false, error: error.message };
  }
  console.error(context, error);
  return { success: false, error: message };
}

// Every admin action in this file changes orders. `refusal` is the answer to return when set.
async function checkOrderEditor() {
  try {
    const { session, error } = await requireApiAdmin({ permission: 'editOrders' });
    return { session, refusal: error ? await error.json() : null };
  } catch (error) {
    return { session: null, refusal: toFailure(error, 'Failed to check order access:', 'Could not check your access. Please try again.') };
  }
}

/** The id as a plain string, or null. A raw value from the browser could be a query object. */
function toRecordId(id) {
  const text = String(id || '');
  return /^[0-9a-fA-F]{24}$/.test(text) ? text : null;
}

/** For public actions. `refusal` is the answer to return when this visitor asks too often. */
async function limitVisitor(name, limits) {
  const requestHeaders = await headers();
  const ip =
    requestHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    requestHeaders.get('x-real-ip') ||
    'anonymous';
  if (checkRateLimit(`${name}_${ip}`, limits).allowed) return null;
  return { success: false, error: 'Too many requests. Please slow down and try again shortly.' };
}

const portalKeySchema = z.enum(NOC_PORTALS.map((portal) => portal.id));

const bookCourierSchema = z.object({
  orderIds: z.array(z.string().max(100)).min(1),
  portalKey: portalKeySchema.default('portal_1'),
});

const linkParcelSchema = z.object({
  orderId: z.string().trim().min(1).max(100),
  parcelNo: z.string().trim().min(1).max(100),
  courierName: z.string().trim().max(100).default('NOC Express'),
  thirdPartyNo: z.string().trim().max(100).default(''),
  portalKey: portalKeySchema.default('portal_1'),
  nocStatus: z.string().trim().max(200).default('Booked'),
  nocStatusTime: z.string().trim().max(100).default(''),
});

// Within 10 minutes. Mobile networks share IP addresses, so the address limit is generous.
const MAX_ORDERS_PER_ADDRESS = 15;
const MAX_ORDERS_PER_PHONE = 3;

function makeOrderId() {
  return `ORD-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
}

function normalizeSourceTag(value) {
  return String(value || '').trim();
}

/** The checkout result for an order that was already placed, for example after a double tap or a retry. */
async function describeExistingOrder(existing) {
  // The WhatsApp link always uses the store's own number from settings,
  // never a number sent by the browser.
  const storeSettings = await getStoreSettings();
  return {
    success: true,
    orderId: existing.orderId,
    orderRecordId: String(existing._id),
    secureToken: existing.secureToken || '',
    totalAmount: existing.totalAmount,
    paymentMethod: resolvePaymentMethod(existing),
    whatsappUrl: createWhatsAppUrl(storeSettings?.whatsappNumber, [
      `*New Order from ${SITE_NAME}*`,
      '',
      '*Customer Details*',
      `Name: ${existing.customerName}`,
      `Phone: ${existing.customerPhone}`,
      `Address: ${existing.customerAddress}`,
      '',
      `*Total:* Rs. ${(existing.totalAmount || 0).toLocaleString('en-PK')}`,
      `*Payment:* ${getPaymentMethodLabel(existing)}`,
      `*Order ID:* ${existing.orderId}`,
    ].join('\n')),
    duplicate: true,
  };
}

async function sendOrderEmails({ order, customerName, userEmail }) {
  try {
    const emailBranding = { ...(await getEmailBranding()), inlineImages: true };
    const adminRecipients = getConfiguredAdminEmails();
    const emailFrom = process.env.EMAIL_FROM || `${emailBranding.storeName || SITE_NAME} <onboarding@resend.dev>`;
    const replyTo = emailBranding.supportEmail || undefined;
    if (adminRecipients.length > 0) {
      const adminHtml = generateOrderEmailHtml(order, emailBranding);
      const adminEmailResult = await getResendClient().emails.send({
        from: emailFrom,
        to: adminRecipients,
        replyTo: order.customerEmail || replyTo,
        subject: `New Order Received - ${customerName}`,
        html: adminHtml,
        attachments: getEmailInlineAttachments(adminHtml),
        headers: {
          'X-Click-Tracking': 'off',
        },
      });
      // Resend returns failures instead of throwing them.
      if (adminEmailResult.error) console.error(`Failed to send admin email for ${order.orderId}:`, adminEmailResult.error);
    }

    if (userEmail) {
      const customerHtml = generateCustomerOrderConfirmationHtml(order, emailBranding);
      const customerEmailResult = await getResendClient().emails.send({
        from: emailFrom,
        to: userEmail,
        replyTo,
        subject: `Thank You for Your Order! - ${order.orderId}`,
        html: customerHtml,
        attachments: getEmailInlineAttachments(customerHtml),
        headers: {
          'X-Click-Tracking': 'off',
        },
      });
      if (customerEmailResult.error) console.error(`Failed to send customer email for ${order.orderId}:`, customerEmailResult.error);
    }
  } catch (emailError) {
    console.error(`Failed to send emails for ${order.orderId}:`, emailError);
  }
}

// ---------------------------------------------------------------------------
// Exported Server Actions
// ---------------------------------------------------------------------------

export async function submitOrderAction(input) {
  try {
    const validation = submitOrderSchema.safeParse(input);
    if (!validation.success) {
      return { success: false, error: validation.error.issues?.[0]?.message || 'Validation failed' };
    }
    const validatedData = validation.data;

    const hasDisallowedItem = validatedData.items.some((item) => {
      const productId = String(item.productId || '').trim().toLowerCase();
      const slug = String(item.slug || '').trim().toLowerCase();
      return (
        productId.startsWith('custom-') ||
        productId.startsWith('unknown-') ||
        slug.startsWith('custom-') ||
        slug.startsWith('unknown-')
      );
    });

    if (hasDisallowedItem) {
      return {
        success: false,
        error: 'Custom or unverified items are not permitted in checkout.',
      };
    }

    await mongooseConnect();
    const Order = (await import('@/models/Order')).default;
    const Coupon = (await import('@/models/Coupon')).default;
    const User = (await import('@/models/User')).default;

    const customerName = validatedData.customerName;
    const customerPhone = validatedData.customerPhone;
    const customerAddress = validatedData.customerAddress;
    const customerCity = validatedData.customerCity;
    const items = validatedData.items;
    const totalAmount = validatedData.totalAmount;
    const notes = validatedData.notes;
    const couponCodeInput = validatedData.couponCode;
    const customerEmail = validatedData.customerEmail;
    const landmark = validatedData.landmark;
    const idempotencyKey = validatedData.idempotencyKey;

    if (idempotencyKey) {
      const existing = await Order.findOne({ idempotencyKey }).lean();
      if (existing) {
        return describeExistingOrder(existing);
      }
    }
    
    const cookieStore = await cookies();
    const requestHeaders = await headers();
    const clientIp =
      requestHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      requestHeaders.get('x-real-ip') ||
      undefined;

    // Two limits: the in-memory one stops bursts from one address, the database one
    // holds across server instances and restarts.
    const windowMs = 10 * 60 * 1000;
    const tooMany =
      !checkRateLimit(`order_${clientIp || 'unknown'}`, { limit: MAX_ORDERS_PER_ADDRESS, windowMs }).allowed ||
      (await Order.countDocuments({
        customerPhone,
        orderType: 'Online',
        createdAt: { $gte: new Date(Date.now() - windowMs) },
      })) >= MAX_ORDERS_PER_PHONE;
    if (tooMany) {
      return {
        success: false,
        error: 'Too many orders in a short time. Please wait a few minutes, or message us on WhatsApp.',
      };
    }
    const clientUserAgent = requestHeaders.get('user-agent') || undefined;
    const siteUrl = getSiteUrlFromHeaders(requestHeaders);
    const fbp = cookieStore.get('_fbp')?.value;
    const fbc = cookieStore.get('_fbc')?.value;

    const [normalizedItems, settings, session] = await Promise.all([
      buildOrderItemsWithSourcing(items),
      getStoreSettings(),
      getServerSession(authOptions),
    ]);
    const canonicalSubtotalAmount = calculateOrderTotal(normalizedItems);
    if (canonicalSubtotalAmount <= 0) {
      return { success: false, error: 'Unable to calculate a valid order total.' };
    }

    const sessionEmail = session?.user?.email ? normalizeEmail(session.user.email) : null;
    const inputEmail = customerEmail ? normalizeEmail(customerEmail) : null;
    const userEmail = sessionEmail || inputEmail || null;

    let appliedCoupon = null;
    if (couponCodeInput) {
      const validationResult = await validateCouponLogic(couponCodeInput, canonicalSubtotalAmount, userEmail, customerPhone);
      if (!validationResult.success) throw new CheckoutError(validationResult.message);
      appliedCoupon = validationResult.coupon;
    }

    const hasFreeDeliveryProduct = normalizedItems.some((item) => Boolean(item.isFreeDelivery));
    const pricing = calculateCheckoutPricing({
      subtotal: canonicalSubtotalAmount,
      city: customerCity,
      settings,
      appliedCoupon,
      hasFreeDeliveryProduct,
      items: normalizedItems,
    });

    const chosenPaymentMethod = validatedData.paymentMethod || PAYMENT_METHODS.COD;
    const isBankDepositAvailable =
      settings?.bankDepositEnabled === true && String(settings?.bankDepositAccountDetails || '').trim().length > 0;
    if (chosenPaymentMethod === PAYMENT_METHODS.COD && settings?.codEnabled === false) {
      return {
        success: false,
        error: isBankDepositAvailable
          ? 'Cash on Delivery is not available right now. Please choose Bank Deposit.'
          : 'Cash on Delivery is not available right now. Please contact us on WhatsApp to place your order.',
      };
    }
    if (chosenPaymentMethod === PAYMENT_METHODS.BANK && !isBankDepositAvailable) {
      return {
        success: false,
        error: 'Bank Deposit is not available right now. Please choose Cash on Delivery.',
      };
    }

    // STRICT VALIDATION
    if (session?.user && !userEmail) {
      return { success: false, error: 'Unable to capture user email.' };
    }

    // Take the stock first (all lines or none), so an order can never be created for
    // units that are not there.
    let order;
    try {
      order = await withStockTransaction(async () => {
        if (appliedCoupon) {
          // A concurrent redemption writes the same coupon, forcing MongoDB to
          // retry this whole callback and recheck both global and customer limits.
          const check = await validateCouponLogic(couponCodeInput, canonicalSubtotalAmount, userEmail, customerPhone);
          if (!check.success) throw new CheckoutError(check.message);
          if (
            String(check.coupon._id) !== String(appliedCoupon._id) ||
            check.coupon.discountType !== appliedCoupon.discountType ||
            check.coupon.discountValue !== appliedCoupon.discountValue
          ) {
            throw new CheckoutError('Coupon changed. Please apply it again.');
          }
          await Coupon.updateOne({ _id: appliedCoupon._id }, { $inc: { usedCount: 1 } });
        }
        const orderItems = await reserveStockForCheckout(normalizedItems);
        return Order.create({
          orderId: makeOrderId(),
          orderType: 'Online',
          idempotencyKey: idempotencyKey || undefined,
          secureToken: crypto.randomUUID(),
          customerEmail: userEmail || null,
          isGuestOrder: !sessionEmail,
          customerName,
          customerPhone,
          customerAddress,
          customerCity,
          landmark,
          items: orderItems,
          totalAmount: pricing.total,
          status: DEFAULT_ORDER_STATUS,
          paymentMethod: chosenPaymentMethod,
          paymentStatus: getInitialPaymentStatus(chosenPaymentMethod),
          notes,
          couponCode: appliedCoupon ? appliedCoupon.code : undefined,
          discountAmount: pricing.discountAmount || 0,
          shippingAmount: pricing.shipping || 0,
          taxAmount: pricing.taxAmount || 0,
          taxRatePercent: pricing.taxRatePercent || 0,
          inventoryAdjusted: true,
          statusHistory: [{ status: DEFAULT_ORDER_STATUS, timestamp: new Date() }],
        });
      });
    } catch (createErr) {
      if (idempotencyKey) {
        const existing = await Order.findOne({ idempotencyKey }).lean();
        if (existing) {
          return describeExistingOrder(existing);
        }
      }
      throw createErr;
    }

    after(async () => {
      try {
        const Invoice = (await import('@/models/Invoice')).default;
        const invoiceNumber = await takeNextInvoiceNumber();

        const invoiceItems = normalizedItems.map((it) => ({
          productId: String(it.productId || ''),
          name: String(it.name || 'Item'),
          image: String(it.image || ''),
          quantity: Math.max(1, Number(it.quantity) || 1),
          price: Math.max(0, Number(it.price) || 0),
          amount: (Math.max(1, Number(it.quantity) || 1)) * (Math.max(0, Number(it.price) || 0)),
        }));

        const subtotal = invoiceItems.reduce((sum, item) => sum + item.amount, 0);

        const invoice = await Invoice.create({
          invoiceNumber,
          orderId: order.orderId,
          orderRef: order._id,
          customerName,
          customerPhone,
          customerEmail: userEmail || '',
          customerAddress,
          customerCity,
          items: invoiceItems,
          subtotal,
          discountAmount: pricing.discountAmount || 0,
          shippingAmount: pricing.shipping || 0,
          totalAmount: pricing.total,
          paidAmount: 0,
          balanceDue: pricing.total,
          status: 'DRAFT',
        });

        await Order.findByIdAndUpdate(order._id, {
          invoiceId: invoice._id,
          invoiceNumber: invoice.invoiceNumber,
        });
      } catch (invoiceErr) {
        console.error('Auto-invoice creation error:', invoiceErr);
      }

      try {
        updateTag(orderTags.all);
        updateTag(dashboardTags.all);
        for (const item of normalizedItems) {
          if (item.slug) {
            updateTag(productTags.detail(item.slug));
          }
        }
      } catch (revalidateError) {
        console.error('Failed to revalidate after order create:', revalidateError);
      }

      const backgroundTasks = [
        sendOrderEmails({ order, customerName, userEmail }),
        sendPurchaseTrackingEvents({
          order,
          items: normalizedItems,
          userData: {
            clientIp,
            clientUserAgent,
            fbp,
            fbc,
          },
          siteUrl,
        }),
      ];

      // Only a signed-in customer's own profile is updated. An email typed into the
      // guest checkout form is used for the confirmation email, never to edit an account.
      if (sessionEmail) {
        backgroundTasks.push(
          (async () => {
            try {
              await User.findOneAndUpdate(
                { email: sessionEmail },
                {
                  $set: {
                    email: sessionEmail,
                    name: customerName,
                    phone: customerPhone,
                    city: customerCity,
                    address: customerAddress,
                    landmark,
                  },
                },
                { new: true, upsert: true, setDefaultsOnInsert: true }
              );
            } catch (profileError) {
              console.error('Error updating user profile:', profileError);
            }
          })()
        );
      }

      backgroundTasks.push(
        (async () => {
          try {
            const Notification = (await import('@/models/Notification')).default;
            await Notification.create({
              type: 'order',
              message: `New Order ${order.orderId} received from ${customerName}`,
              link: `/admin/orders/${order._id}`,
              metadata: {
                id: order.orderId,
                userName: customerName,
              },
            });
          } catch (notifyError) {
            console.error('Failed to create order notification:', notifyError);
          }
        })()
      );

      backgroundTasks.push(
        (async () => {
          try {
            const AbandonedCart = (await import('@/models/AbandonedCart')).default;
            if (customerPhone) {
              await AbandonedCart.updateMany(
                { phone: customerPhone, status: 'ABANDONED' },
                { $set: { status: 'RECOVERED', recoveredOrderId: order.orderId } }
              );
            }
          } catch (abandonErr) {
            console.error('Failed to mark abandoned cart recovered:', abandonErr);
          }
        })()
      );

      await Promise.allSettled(backgroundTasks);
    });

    const storeDisplayName = settings?.storeName || SITE_NAME;
    const lines = [
      `*New Order from ${storeDisplayName}*`,
      '',
      '*Customer Details*',
      `Name: ${customerName}`,
      `Phone: ${customerPhone}`,
      `Address: ${customerAddress}`,
    ];

    if (notes) {
      lines.push(`Notes: ${notes}`);
    }

    lines.push('', '*Items*');
    normalizedItems.forEach((item, index) => {
      lines.push(`${index + 1}. ${item.name} - ${item.quantity} x Rs. ${item.price.toLocaleString('en-PK')}`);
    });
    lines.push('', `*Total:* Rs. ${pricing.total.toLocaleString('en-PK')}`);
    lines.push(`*Payment:* ${getPaymentMethodLabel(order)}`);
    lines.push(`*Order ID:* ${order.orderId}`);

    if (!sessionEmail) {
      try {
        const ids = parseGuestOrderIds(cookieStore.get(GUEST_ORDERS_COOKIE)?.value);
        cookieStore.set(GUEST_ORDERS_COOKIE, encodeGuestOrderIds([...ids, order.orderId]), {
          path: '/',
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: GUEST_COOKIE_MAX_AGE,
        });
      } catch {
        // The committed order is still accessible via its secure tracking link.
        console.warn('Could not save guest order claims.');
      }
    }

    return {
      success: true,
      orderId: order.orderId,
      orderRecordId: String(order._id),
      secureToken: order.secureToken,
      totalAmount: pricing.total,
      paymentMethod: chosenPaymentMethod,
      items: normalizedItems.map(item => ({
        productId: item.productId,
        name: item.name,
        image: item.image || '',
      })),
      whatsappUrl: createWhatsAppUrl(settings?.whatsappNumber, lines.join('\n')),
    };
  } catch (error) {
    if (!(error instanceof CheckoutError)) console.error('submitOrderAction failed:', error);
    return {
      success: false,
      error:
        error instanceof CheckoutError
          ? error.message
          : 'We could not place your order right now. Please try again, or message us on WhatsApp and we will place it for you.',
    };
  }
}

export async function getLastOrderDetailsAction() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return { success: false, error: 'Please sign in first.' };

    await mongooseConnect();
    const Order = (await import('@/models/Order')).default;

    const lastOrder = await Order.findOne(getAccountOrderFilter(session.user.email))
      .sort({ createdAt: -1 })
      .lean();

    if (!lastOrder) return { success: false, error: 'No previous order found.' };

    return {
      success: true,
      phone: lastOrder.customerPhone || '',
      address: lastOrder.customerAddress || '',
      addressOnly: lastOrder.customerAddress || '',
      city: lastOrder.customerCity || '',
      landmark: lastOrder.landmark || '',
    };
  } catch (error) {
    return toFailure(error, 'Failed to load last order details:', 'Could not load your last order.');
  }
}

export async function linkOrdersAction(phone) {
  try {
    return await linkOrders(phone);
  } catch (error) {
    return toFailure(error, 'Failed to link orders:', 'Something went wrong. Please try again.');
  }
}

async function linkOrders(phone) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return { success: false, error: 'You must be signed in to link orders to your account.' };
  }

  const validation = linkOrdersSchema.safeParse({ phone });
  if (!validation.success) {
    return { success: false, error: validation.error.issues?.[0]?.message || 'Validation failed' };
  }
  
  const userEmail = normalizeEmail(session.user.email);
  const normalizedPhone = validation.data.phone;

  await mongooseConnect();
  const User = (await import('@/models/User')).default;
  const Order = (await import('@/models/Order')).default;

  // 1. Update User profile with this phone
  await User.findOneAndUpdate(
    { email: userEmail },
    { phone: normalizedPhone },
    { upsert: true }
  );

  // 2. Only link orders placed in the same browser session to prevent unauthorized claiming
  const cookieStore = await cookies();
  const sessionOrderIds = parseGuestOrderIds(cookieStore.get(GUEST_ORDERS_COOKIE)?.value);

  if (sessionOrderIds.length === 0) {
    return {
      success: false,
      error: 'No guest orders found from this session to link, but your phone has been saved to your profile.',
    };
  }

  const phoneRegex = getPhoneRegex(normalizedPhone);
  let modifiedCount = 0;

  if (phoneRegex) {
    const result = await Order.updateMany(
      getPhoneClaimFilter(phoneRegex, sessionOrderIds),
      { $set: { customerEmail: userEmail, isGuestOrder: false } }
    );
    modifiedCount = result.modifiedCount;
  }

  if (modifiedCount > 0) {
    revalidatePath('/orders');
    return {
      success: true,
      message: `Successfully linked ${modifiedCount} order(s) to your account.`
    };
  } else {
    return {
      success: false,
      error: 'No unlinked orders from this session matched this phone number, but your phone has been saved to your profile.'
    };
  }
}

/** Public: anyone can look up an order, so it limits itself per visitor. */
export async function trackGuestOrderAction(input = {}) {
  try {
    const refusal = await limitVisitor('track_order', { limit: 20, windowMs: 60000 });
    return refusal || (await trackGuestOrder(input));
  } catch (error) {
    return toFailure(error, 'Failed to look up guest order:', 'Something went wrong while checking your order.');
  }
}

async function trackGuestOrder(input) {
  const validation = trackGuestOrderSchema.safeParse(input);
  if (!validation.success) {
    return { success: false, error: validation.error.issues?.[0]?.message || 'Validation failed' };
  }
  
  const safeOrderId = validation.data.orderId.toUpperCase();
  const normalizedPhone = validation.data.phone;

  await mongooseConnect();
  const Order = (await import('@/models/Order')).default;

  const phoneRegex = getPhoneRegex(normalizedPhone);
  if (!phoneRegex) {
    return { success: false, error: 'Enter a valid phone number.' };
  }

  const order = await Order.findOne({
    orderId: safeOrderId,
    customerPhone: { $regex: phoneRegex },
  }).select('_id secureToken').lean();

  if (!order?._id) {
    return { success: false, error: 'We could not find an order matching those details.' };
  }

  let secureToken = String(order.secureToken || '').trim();
  if (!secureToken) {
    secureToken = crypto.randomUUID();
    await Order.updateOne({ _id: order._id }, { $set: { secureToken } });
  }

  return {
    success: true,
    redirectUrl: `/orders/${order._id.toString()}?token=${encodeURIComponent(secureToken)}`,
  };
}

export async function createDraftOrderAction(input = {}) {
  const { refusal } = await checkOrderEditor();
  if (refusal) return refusal;

  const validation = draftOrderSchema.safeParse(input);
  if (!validation.success) {
    return { success: false, error: validation.error.issues?.[0]?.message || 'Validation failed' };
  }
  const validatedData = validation.data;

  try {
    await mongooseConnect();
    const Order = (await import('@/models/Order')).default;
    const OrderLog = (await import('@/models/OrderLog')).default;

    const customerName = validatedData.customerName;
    const customerEmail = validatedData.customerEmail ? normalizeEmail(validatedData.customerEmail) : '';
    const customerPhone = validatedData.customerPhone;
    const customerAddress = validatedData.customerAddress;
    const customerCity = validatedData.customerCity;
    const landmark = validatedData.landmark;
    const notes = validatedData.notes;
    const sourceTag = validatedData.sourceTag;
    const itemType = validatedData.itemType || 'Mix';
    const weight = Math.max(0.5, validatedData.weight || 2);
    const requestedItems = validatedData.items;

    const normalizedItems = await buildOrderItemsWithSourcing(requestedItems);
    const totalAmount = calculateOrderTotal(normalizedItems);
    if (totalAmount <= 0) {
      return { success: false, error: 'Unable to calculate a valid draft order total.' };
    }

    const orderQuantity = normalizedItems.reduce(
      (sum, item) => sum + Math.max(1, Number(item?.quantity || 1)),
      0
    );

    // manualCodAmount: if provided, use it; otherwise leave undefined (= auto = totalAmount)
    const manualCodAmount = (validatedData.manualCodAmount !== undefined && validatedData.manualCodAmount !== '') ? validatedData.manualCodAmount : undefined;

    const order = await Order.create({
      orderId: makeOrderId(),
      orderType: 'Admin',
      secureToken: crypto.randomUUID(),
      customerEmail: customerEmail || null,
      customerName,
      customerPhone,
      customerAddress,
      customerCity,
      landmark,
      items: normalizedItems,
      totalAmount,
      status: DEFAULT_ORDER_STATUS,
      notes,
      isDraft: true,
      sourceTag,
      itemType,
      orderQuantity,
      weight,
      ...(manualCodAmount !== undefined && { manualCodAmount }),
    });

    // Auto-generate linked Invoice if requested
    if (validatedData.createLinkedInvoice !== false) {
      try {
        const Invoice = (await import('@/models/Invoice')).default;
        const invoiceNumber = await takeNextInvoiceNumber();

        const invoiceItems = normalizedItems.map((it) => ({
          productId: String(it.productId || ''),
          name: String(it.name || 'Item'),
          image: String(it.image || ''),
          quantity: Math.max(1, Number(it.quantity) || 1),
          price: Math.max(0, Number(it.price) || 0),
          amount: Math.max(1, Number(it.quantity) || 1) * Math.max(0, Number(it.price) || 0),
        }));

        const subtotal = invoiceItems.reduce((sum, item) => sum + item.amount, 0);

        const invoice = await Invoice.create({
          invoiceNumber,
          orderId: order.orderId,
          orderRef: order._id,
          customerName,
          customerPhone,
          customerEmail: customerEmail || '',
          customerAddress,
          customerCity,
          landmark,
          items: invoiceItems,
          subtotal,
          discountAmount: 0,
          shippingAmount: 0,
          totalAmount,
          paidAmount: 0,
          balanceDue: totalAmount,
          status: 'DRAFT',
          customerNotes: notes || '',
        });

        order.invoiceId = invoice._id;
        order.invoiceNumber = invoice.invoiceNumber;
        await order.save();
        revalidatePath('/admin/invoices');
      } catch (invoiceErr) {
        console.error('Auto-invoice creation error in draft order:', invoiceErr);
      }
    }

    try {
      const ManualCustomer = (await import('@/models/ManualCustomer')).default;
      await ManualCustomer.findOneAndUpdate(
        { phone: customerPhone },
        { 
          $set: { 
            name: customerName,
            email: customerEmail || undefined,
            address: customerAddress,
            city: customerCity
          } 
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    } catch (err) {
      console.error('Failed to upsert manual customer:', err);
    }

    const session = await getServerSession(authOptions);
    await OrderLog.create({
      orderId: order._id,
      action: 'CREATE',
      details: sourceTag ? `Draft order created from ${sourceTag}` : 'Draft order created',
      adminName: session?.user?.name,
      adminEmail: session?.user?.email,
    });

    updateTag(orderTags.all);
    updateTag(dashboardTags.all);
    revalidatePath('/admin/orders');

    return { success: true, data: JSON.parse(JSON.stringify(order)) };
  } catch (error) {
    return toFailure(error, 'Failed to create draft order:', 'Could not create the draft order. Please try again.');
  }
}

export async function updateOrderAction(id, updates) {
  const { refusal } = await checkOrderEditor();
  if (refusal) return refusal;

  const validation = updateOrderSchema.safeParse(updates);
  if (!validation.success) {
    return { success: false, error: validation.error.issues?.[0]?.message || 'Validation failed' };
  }
  const validatedData = validation.data;

  try {
    await mongooseConnect();
    const Order = (await import('@/models/Order')).default;
    const OrderLog = (await import('@/models/OrderLog')).default;

    const recordId = toRecordId(id);
    const order = recordId && (await Order.findById(recordId));
    if (!order) {
      return { success: false, error: 'Order not found' };
    }

    // Explicitly mapping allowed fields for security
    if (validatedData.customerName !== undefined) order.customerName = validatedData.customerName;
    if (validatedData.customerPhone !== undefined) order.customerPhone = validatedData.customerPhone;
    if (validatedData.customerAddress !== undefined) order.customerAddress = validatedData.customerAddress;
    if (validatedData.customerCity !== undefined) order.customerCity = validatedData.customerCity;
    if (validatedData.landmark !== undefined) order.landmark = validatedData.landmark;
    if (validatedData.customerEmail !== undefined) order.customerEmail = validatedData.customerEmail;
    if (validatedData.sourceTag !== undefined) order.sourceTag = validatedData.sourceTag;
    if (validatedData.orderType !== undefined) order.orderType = validatedData.orderType;

    const nextStatus = validatedData.status !== undefined ? normalizeOrderStatus(validatedData.status) : undefined;
    const hasStatusChanged = nextStatus !== undefined && nextStatus !== order.status;
    const oldStatus = order.status;
    const wasDraft = order.isDraft === true;

    if (nextStatus !== undefined) {
      const problem = transitionError(order, nextStatus);
      if (problem) return { success: false, error: problem };
      if (hasStatusChanged) {
        order.statusHistory ??= [];
        order.statusHistory.push({ status: nextStatus, timestamp: new Date() });
      }
      order.status = nextStatus;
      order.isDraft = false;
    }
    if (validatedData.trackingNumber !== undefined) order.trackingNumber = validatedData.trackingNumber;
    if (validatedData.nocThirdPartyNo !== undefined) order.nocThirdPartyNo = validatedData.nocThirdPartyNo;
    if (validatedData.nocParcelNo !== undefined) order.nocParcelNo = validatedData.nocParcelNo;
    if (validatedData.courierName !== undefined) order.courierName = validatedData.courierName;

    if (validatedData.notes !== undefined) order.notes = validatedData.notes;
    if (validatedData.items !== undefined && Array.isArray(validatedData.items)) {
      const normalizedItems = await buildOrderItemsWithSourcing(validatedData.items);
      order.items = normalizedItems;
      const subtotal = calculateOrderTotal(normalizedItems);
      const taxAmount = Number(order.taxAmount) || 0;
      order.totalAmount = Math.max(0, subtotal - (Number(order.discountAmount) || 0) + (Number(order.shippingAmount) || 0) + taxAmount);
      order.orderQuantity = normalizedItems.reduce((s, i) => s + Number(i.quantity || 1), 0);
      if (validatedData.manualCodAmount === undefined) {
        order.manualCodAmount = order.totalAmount;
      }
    }

    if (validatedData.weight !== undefined) order.weight = validatedData.weight;
    if (validatedData.itemType !== undefined) order.itemType = validatedData.itemType;
    if (validatedData.orderQuantity !== undefined) order.orderQuantity = validatedData.orderQuantity;

    if (validatedData.manualCodAmount !== undefined) {
      order.manualCodAmount = (validatedData.manualCodAmount === '' || validatedData.manualCodAmount == null)
        ? order.totalAmount
        : Math.max(0, Number(validatedData.manualCodAmount));
    }

    await saveOrderWithStock(order, { publishing: wasDraft, replaceItems: Array.isArray(validatedData.items) });

    try {
      if (order.customerPhone && order.customerName) {
        const ManualCustomer = (await import('@/models/ManualCustomer')).default;
        await ManualCustomer.findOneAndUpdate(
          { phone: order.customerPhone },
          { 
            $set: { 
              name: order.customerName,
              email: order.customerEmail || undefined,
              address: order.customerAddress,
              city: order.customerCity
            } 
          },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );
      }
    } catch (err) {
      console.error('Failed to upsert manual customer on update:', err);
    }

    // Auto-sync: When order moves to Shipped/Delivered, automatically move linked DRAFT invoice to SENT
    try {
      if (['Shipped', 'Out For Delivery', 'Delivered'].includes(order.status)) {
        const Invoice = (await import('@/models/Invoice')).default;
        const invoiceQueries = [];
        if (order.invoiceId) invoiceQueries.push({ _id: order.invoiceId });
        if (order.invoiceNumber) invoiceQueries.push({ invoiceNumber: order.invoiceNumber });
        if (order.orderId) invoiceQueries.push({ orderId: order.orderId });
        invoiceQueries.push({ orderRef: order._id });

        await Invoice.updateMany(
          { $or: invoiceQueries, status: 'DRAFT', isDeleted: false },
          { $set: { status: 'SENT' } }
        );
        revalidatePath('/admin/invoices');
      }
    } catch (invSyncErr) {
      console.error('Failed to sync invoice status on order update:', invSyncErr);
    }

    // Log the change
    try {
      const session = await getServerSession(authOptions);
      let details = 'Order updated';
      let action = 'UPDATE';

      if (wasDraft && order.isDraft === false && hasStatusChanged) {
        action = 'STATUS_CHANGE';
        details = `Draft published and status changed from Draft to ${order.status}`;
      } else if (wasDraft && order.isDraft === false) {
        action = 'STATUS_CHANGE';
        details = `Draft published to ${order.status}`;
      } else if (hasStatusChanged) {
        action = 'STATUS_CHANGE';
        details = `Status changed from ${oldStatus} to ${order.status}`;
      } else if (validatedData.trackingNumber !== undefined) {
        action = 'TRACKING_UPDATE';
        details = `Tracking Number set to ${order.trackingNumber}`;
      }

      await OrderLog.create({
        orderId: order._id,
        action,
        details,
        previousStatus: hasStatusChanged ? oldStatus : (wasDraft && order.isDraft === false ? 'Draft' : undefined),
        newStatus: hasStatusChanged ? order.status : (wasDraft && order.isDraft === false ? order.status : undefined),
        adminName: session?.user?.name,
        adminEmail: session?.user?.email,
      });
    } catch (logError) {
      console.error('Failed to create order log:', logError);
    }

    if (hasStatusChanged && nextStatus === 'Delivered' && order.customerEmail) {
      after(async () => {
        await sendOrderDeliveredEmail({ order });
      });
    }

    updateTag(orderTags.all);
    updateTag(dashboardTags.all);
    revalidatePath('/admin/orders');

    return { success: true, data: JSON.parse(JSON.stringify(order)) };
  } catch (error) {
    return toFailure(error, 'Failed to update order:', 'Could not update the order. Please try again.');
  }
}

export async function bulkUpdateOrderStatusAction({
  orderIds = [],
  nextStatus,
  allowedCurrentStatuses = [],
  logReason = '',
} = {}) {
  const { refusal } = await checkOrderEditor();
  if (refusal) return refusal;

  try {
    await mongooseConnect();
    const Order = (await import('@/models/Order')).default;
    const OrderLog = (await import('@/models/OrderLog')).default;

    const normalizedIds = Array.from(
      new Set(
        (Array.isArray(orderIds) ? orderIds : [])
          .map((value) => String(value || '').trim())
          .filter(Boolean)
      )
    );

    if (normalizedIds.length === 0) {
      return { success: false, error: 'Select at least one order' };
    }

    const normalizedNextStatus = normalizeOrderStatus(nextStatus);
    if (!String(nextStatus ?? '').trim() || !isValidOrderStatus(normalizedNextStatus)) {
      return { success: false, error: 'Invalid order status' };
    }

    const normalizedAllowedStatuses = Array.from(
      new Set(
        (Array.isArray(allowedCurrentStatuses) ? allowedCurrentStatuses : [])
          .map((status) => normalizeOrderStatus(status))
          .filter(Boolean)
      )
    );

    const reason = String(logReason || '').trim().slice(0, 500);
    const session = await getServerSession(authOptions);
    const orders = await Order.find({ _id: { $in: normalizedIds } });
    const blockedOrders = [];
    const updatedOrders = [];
    const changedOrders = [];
    const logs = [];

    for (const order of orders) {
      const currentStatus = normalizeOrderStatus(order.status);
      const wasDraft = order.isDraft === true;

      const problem = transitionError(order, normalizedNextStatus);
      if (problem || (
        normalizedAllowedStatuses.length > 0 &&
        !normalizedAllowedStatuses.some((status) => {
          const queryValue = getOrderStatusQueryValue(status);
          if (typeof queryValue === 'string') {
            return currentStatus === queryValue;
          }
          return Array.isArray(queryValue?.$in) && queryValue.$in.includes(order.status);
        })
      )) {
        blockedOrders.push({
          reason: problem,
          _id: order._id.toString(),
          orderId: order.orderId,
          status: currentStatus,
        });
        continue;
      }

      if (currentStatus === normalizedNextStatus && !wasDraft) {
        continue;
      }

      const previousStatus = currentStatus;
      order.status = normalizedNextStatus;
      if (wasDraft) {
        order.isDraft = false;
      }
      if (!Array.isArray(order.statusHistory)) {
        order.statusHistory = [];
      }
      order.statusHistory.push({
        status: normalizedNextStatus,
        timestamp: new Date(),
      });
      await saveOrderWithStock(order, { publishing: wasDraft });

      updatedOrders.push(order._id.toString());
      changedOrders.push(order);
      logs.push({
        orderId: order._id,
        action: 'STATUS_CHANGE',
        details:
          reason ||
          (wasDraft
            ? `Draft published and status changed from Draft to ${normalizedNextStatus}`
            : `Status changed from ${previousStatus} to ${normalizedNextStatus}`),
        previousStatus: wasDraft ? 'Draft' : previousStatus,
        newStatus: normalizedNextStatus,
        adminName: session?.user?.name,
        adminEmail: session?.user?.email,
      });
    }

    if (logs.length > 0) {
      await OrderLog.insertMany(logs, { ordered: false });
    }

    // Auto-sync invoices to SENT if orders were shipped
    try {
      if (['Shipped', 'Out For Delivery', 'Delivered'].includes(normalizedNextStatus) && updatedOrders.length > 0) {
        const Invoice = (await import('@/models/Invoice')).default;
        await Invoice.updateMany(
          {
            $or: [
              { orderRef: { $in: updatedOrders } },
              { orderId: { $in: changedOrders.map((o) => o.orderId).filter(Boolean) } },
              { _id: { $in: changedOrders.map((o) => o.invoiceId).filter(Boolean) } },
            ],
            status: 'DRAFT',
            isDeleted: false,
          },
          { $set: { status: 'SENT' } }
        );
        revalidatePath('/admin/invoices');
      }
    } catch (invBulkErr) {
      console.error('Failed to sync invoices on bulk order update:', invBulkErr);
    }

    if (normalizedNextStatus === 'Delivered' && changedOrders.length > 0) {
      after(async () => {
        for (const order of changedOrders) {
          if (order.customerEmail) {
            await sendOrderDeliveredEmail({ order });
          }
        }
      });
    }

    updateTag(orderTags.all);
    updateTag(dashboardTags.all);
    revalidatePath('/admin/orders');

    return {
      success: true,
      updatedCount: updatedOrders.length,
      updatedOrderIds: updatedOrders,
      blockedOrders,
    };
  } catch (error) {
    // Orders before the failing one are already saved.
    updateTag(orderTags.all);
    updateTag(dashboardTags.all);
    revalidatePath('/admin/orders');
    return toFailure(error, 'Failed to bulk update orders:', 'Could not update the selected orders. Refresh the page and try again.');
  }
}

export async function deleteOrderAction(id) {
  const { refusal } = await checkOrderEditor();
  if (refusal) return refusal;

  try {
    await mongooseConnect();
    const Order = (await import('@/models/Order')).default;
    const OrderLog = (await import('@/models/OrderLog')).default;

    const recordId = toRecordId(id);
    const order = recordId && (await Order.findById(recordId));
    if (!order) return { success: false, error: 'Order not found.' };
    if (order.isDeleted) return { success: false, error: 'Order is already in trash.' };

    order.isDeleted = true;
    order.deletedAt = new Date();
    await saveOrderWithStock(order);

    // 2-way sync: Also move linked invoice to trash
    try {
      const Invoice = (await import('@/models/Invoice')).default;
      const invoiceQueries = [];
      if (order.invoiceId) invoiceQueries.push({ _id: order.invoiceId });
      if (order.invoiceNumber) invoiceQueries.push({ invoiceNumber: order.invoiceNumber });
      if (order.orderId) invoiceQueries.push({ orderId: order.orderId });
      invoiceQueries.push({ orderRef: order._id });

      await Invoice.updateMany(
        { $or: invoiceQueries, isDeleted: false },
        { $set: { isDeleted: true, deletedAt: new Date() } }
      );
      revalidatePath('/admin/invoices');
    } catch (invDelErr) {
      console.error('Failed to sync invoice deletion on order delete:', invDelErr);
    }

    const session = await getServerSession(authOptions);
    await OrderLog.create({
      orderId: order._id,
      action: 'DELETE',
      details: `Order moved to trash`,
      adminName: session?.user?.name,
      adminEmail: session?.user?.email,
    });

    updateTag(orderTags.all);
    updateTag(dashboardTags.all);
    revalidatePath('/admin/orders');
    return { success: true };
  } catch (error) {
    return toFailure(error, 'Failed to delete order:', 'Could not move the order to trash. Please try again.');
  }
}

export async function bulkDeleteOrdersAction(orderIds) {
  const { refusal } = await checkOrderEditor();
  if (refusal) return refusal;

  try {
    await mongooseConnect();
    const Order = (await import('@/models/Order')).default;
    const OrderLog = (await import('@/models/OrderLog')).default;
    const Invoice = (await import('@/models/Invoice')).default;

    if (!Array.isArray(orderIds) || orderIds.length === 0) {
      return { success: false, error: 'No orders specified for deletion.' };
    }

    const mongoose = (await import('mongoose')).default;
    const stringIds = orderIds.map(String);
    const validObjectIds = stringIds
      .filter(toRecordId)
      .map((id) => new mongoose.Types.ObjectId(id));

    const query = {
      $or: [
        { _id: { $in: validObjectIds } },
        { orderId: { $in: stringIds } },
      ],
      isDeleted: { $ne: true },
    };

    const targetOrders = await Order.find(query).select('_id orderId invoiceId invoiceNumber').lean();
    if (targetOrders.length === 0) {
      revalidatePath('/admin/orders'); // the page still listed orders that are gone
      return { success: true, count: 0, message: 'No matching active orders to delete.' };
    }

    const matchedIds = targetOrders.map((o) => o._id);
    const now = new Date();

    await withStockTransaction(async () => {
      await Order.updateMany(
        { _id: { $in: matchedIds } },
        { $set: { isDeleted: true, deletedAt: now } }
      );
      for (const orderRecordId of matchedIds) await syncOrderStock(orderRecordId);
    });

    // Sync invoices
    try {
      const invoiceOrs = [];
      targetOrders.forEach((o) => {
        if (o.invoiceId) invoiceOrs.push({ _id: o.invoiceId });
        if (o.invoiceNumber) invoiceOrs.push({ invoiceNumber: o.invoiceNumber });
        if (o.orderId) invoiceOrs.push({ orderId: o.orderId });
        invoiceOrs.push({ orderRef: o._id });
      });

      if (invoiceOrs.length > 0) {
        await Invoice.updateMany(
          { $or: invoiceOrs, isDeleted: false },
          { $set: { isDeleted: true, deletedAt: now } }
        );
        revalidatePath('/admin/invoices');
      }
    } catch (invBulkDelErr) {
      console.error('Failed to sync invoices on bulk order deletion:', invBulkDelErr);
    }

    const session = await getServerSession(authOptions);
    const logDocs = targetOrders.map((o) => ({
      orderId: o._id,
      action: 'DELETE',
      details: `Bulk moved to trash (${targetOrders.length} orders total)`,
      adminName: session?.user?.name,
      adminEmail: session?.user?.email,
    }));
    await OrderLog.insertMany(logDocs, { ordered: false }).catch(() => {});

    updateTag(orderTags.all);
    updateTag(dashboardTags.all);
    revalidatePath('/admin/orders');

    return {
      success: true,
      count: targetOrders.length,
      deletedIds: matchedIds.map(String),
      message: `Moved ${targetOrders.length} order(s) to Trash.`,
    };
  } catch (error) {
    return toFailure(error, 'Failed to bulk delete orders:', 'Could not move the selected orders to trash. Please try again.');
  }
}

export async function restoreOrderAction(id) {
  const { refusal } = await checkOrderEditor();
  if (refusal) return refusal;

  try {
    await mongooseConnect();
    const Order = (await import('@/models/Order')).default;
    const OrderLog = (await import('@/models/OrderLog')).default;

    const recordId = toRecordId(id);
    const order = recordId && (await Order.findById(recordId));
    if (!order) return { success: false, error: 'Order not found.' };

    order.isDeleted = false;
    order.deletedAt = null;
    await saveOrderWithStock(order);

    // 2-way sync: Also restore linked invoice from trash
    try {
      const Invoice = (await import('@/models/Invoice')).default;
      const invoiceQueries = [];
      if (order.invoiceId) invoiceQueries.push({ _id: order.invoiceId });
      if (order.invoiceNumber) invoiceQueries.push({ invoiceNumber: order.invoiceNumber });
      if (order.orderId) invoiceQueries.push({ orderId: order.orderId });
      invoiceQueries.push({ orderRef: order._id });

      await Invoice.updateMany(
        { $or: invoiceQueries, isDeleted: true },
        { $set: { isDeleted: false, deletedAt: null } }
      );
      revalidatePath('/admin/invoices');
    } catch (invResErr) {
      console.error('Failed to sync invoice restore on order restore:', invResErr);
    }

    const session = await getServerSession(authOptions);
    await OrderLog.create({
      orderId: order._id,
      action: 'RESTORE',
      details: `Order restored from trash`,
      adminName: session?.user?.name,
      adminEmail: session?.user?.email,
    });

    updateTag(orderTags.all);
    updateTag(dashboardTags.all);
    revalidatePath('/admin/orders');
    return { success: true };
  } catch (error) {
    return toFailure(error, 'Failed to restore order:', 'Could not restore the order. Please try again.');
  }
}

export async function hardDeleteOrderAction(id) {
  const { refusal } = await checkOrderEditor();
  if (refusal) return refusal;

  try {
    await mongooseConnect();
    const Order = (await import('@/models/Order')).default;

    const recordId = toRecordId(id);
    const order = recordId && (await Order.findById(recordId));
    if (!order) return { success: false, error: 'Order not found.' };
    order.isDeleted = true;
    await withStockTransaction(async () => {
      await saveOrderWithStock(order);
      await Order.deleteOne({ _id: recordId });
    });

    updateTag(orderTags.all);
    updateTag(dashboardTags.all);
    revalidatePath('/admin/orders');
    return { success: true };
  } catch (error) {
    return toFailure(error, 'Failed to permanently delete order:', 'Could not permanently delete the order. Please try again.');
  }
}

export async function emptyTrashAction() {
  const { refusal } = await checkOrderEditor();
  if (refusal) return refusal;

  try {
    await mongooseConnect();
    const Order = (await import('@/models/Order')).default;

    for (const trashed of await Order.find({ isDeleted: true }).select('_id').lean()) {
      await syncOrderStock(trashed._id);
    }
    const result = await Order.deleteMany({ isDeleted: true });
    updateTag(orderTags.all);
    updateTag(dashboardTags.all);
    revalidatePath('/admin/orders');
    return { success: true, deletedCount: result.deletedCount || 0 };
  } catch (error) {
    return toFailure(error, 'Failed to empty trash:', 'Could not empty the trash. Please try again.');
  }
}

export async function markBankPaymentReceivedAction(id) {
  const { session, refusal } = await checkOrderEditor();
  if (refusal) return refusal;

  const recordId = toRecordId(id);
  if (!recordId) return { success: false, error: 'Order not found.' };

  try {
    await mongooseConnect();
    const Order = (await import('@/models/Order')).default;
    const OrderLog = (await import('@/models/OrderLog')).default;

    const order = await withStockTransaction(async () => {
      // Conditional update: clicking twice, or two staff at once, records one payment.
      const order = await Order.findOneAndUpdate(
        { _id: recordId, isDeleted: { $ne: true }, paymentStatus: PAYMENT_STATUSES.PENDING_BANK },
        { $set: { paymentStatus: PAYMENT_STATUSES.PAID } },
        { returnDocument: 'after' },
      ).lean();
      if (!order) {
        return null;
      }

      await OrderLog.create({
        orderId: order._id,
        action: 'PAYMENT_RECEIVED',
        details: 'Bank payment marked as received',
        adminName: session?.user?.name,
        adminEmail: session?.user?.email,
      });

      const Invoice = (await import('@/models/Invoice')).default;
      const invoice = await Invoice.findOne({
        $or: [{ orderRef: order._id }, ...(order.invoiceId ? [{ _id: order.invoiceId }] : [])],
        isDeleted: false,
      })
        .select('_id balanceDue')
        .lean();
      if (invoice && invoice.balanceDue > 0) {
        const { recordPaymentAction } = await import('@/features/invoice/invoice-actions');
        const payment = await recordPaymentAction({
          invoiceId: String(invoice._id),
          amount: invoice.balanceDue,
          paymentMode: 'Bank Transfer',
          notes: `Bank deposit verified for ${order.orderId}`,
        });
        // The action answers instead of throwing. Throw here so the order update rolls back.
        if (payment?.success === false) {
          throw new ExpectedError(payment.error || 'Could not save the payment. Please try again.');
        }
      }
      return order;
    });
    if (!order) return { success: false, error: 'This order has no bank payment waiting for verification.' };

    updateTag(orderTags.all);
    updateTag(dashboardTags.all);
    revalidatePath('/admin/orders');
    revalidatePath(`/admin/orders/${order._id}`);

    return { success: true, paymentStatus: order.paymentStatus };
  } catch (error) {
    return toFailure(error, 'Failed to mark bank payment received:', 'Could not save the payment. Please try again.');
  }
}

export async function bookCourierAction(input = {}) {
  const { refusal } = await checkOrderEditor();
  if (refusal) return refusal;

  try {
    const validation = bookCourierSchema.safeParse(input);
    if (!validation.success) {
      return {
        success: false,
        error: validation.error.issues[0].path[0] === 'portalKey'
          ? 'Please choose a valid courier account.'
          : 'Please provide a list of order IDs to book.',
      };
    }
    const { orderIds, portalKey } = validation.data;

    await mongooseConnect();
    const Order = (await import('@/models/Order')).default;

    // Fetch target orders
    const orders = await Order.find({
      $or: [
        { _id: { $in: orderIds.filter((id) => /^[0-9a-fA-F]{24}$/.test(id)) } },
        { orderId: { $in: orderIds } },
      ],
      isDeleted: { $ne: true },
    });

    if (!orders || orders.length === 0) {
      return { success: false, error: 'No matching orders found to book.' };
    }

    // Preserve selection order
    const orderMap = new Map();
    orders.forEach((o) => {
      orderMap.set(String(o._id), o);
      if (o.orderId) orderMap.set(String(o.orderId), o);
    });

    const orderedList = [];
    orderIds.forEach((id) => {
      const found = orderMap.get(String(id));
      if (found && !orderedList.some((m) => String(m._id) === String(found._id))) {
        orderedList.push(found);
      }
    });

    const targetOrders = orderedList.length > 0 ? orderedList : orders;

    // Book each order with its own dedicated NOC API call so NOC creates distinct CNs
    const now = new Date();
    const formattedNow = formatFullDateTime(now);

    const updatedOrders = [];
    const failedOrders = [];
    const parcelNumbers = [];

    const bookingPromises = targetOrders.map(async (order) => {
      if (isBankPaymentPending(order)) {
        return { success: false, orderId: order.orderId, error: BANK_PENDING_MESSAGE };
      }

      const problem = transitionError(order, 'Shipped', true);
      if (problem) return { success: false, orderId: order.orderId, error: problem };
      const wasDraft = order.isDraft === true;
      const codVal = getCodAmount(order);

      const emailRaw = (order.customerEmail || '').trim();
      const emailVal =
        emailRaw && emailRaw.includes('@') && emailRaw.includes('.')
          ? emailRaw
          : 'customer@chinaunique.pk';

      const singleParcelPayload = [
        {
          consigneeName: order.customerName || 'Customer',
          consigneeAddress: order.customerAddress || 'Address',
          consigneeEmail: emailVal,
          consigneeCellNo: order.customerPhone || '',
          itemType: order.itemType || 'Mix',
          city: order.customerCity || 'Karachi',
          quantity: order.orderQuantity || 1,
          codAmount: codVal,
          weight: order.weight || 2,
          specialInstruction: order.landmark || order.notes || '',
        },
      ];

      let bookedParcelNo = '';
      try {
        const apiResult = await bookNocParcels(singleParcelPayload, portalKey);

        if (apiResult.Response !== 'success') {
          throw new ExpectedError(
            apiResult.ErrorDescription || 'NOC Courier booking failed for this order.'
          );
        }

        // Parse unique parcel number from "Parcel Booked Successfully :16216206417422"
        const desc = apiResult.ErrorDescription || '';
        const colonIdx = desc.indexOf(':');
        let trackingNo = '';
        if (colonIdx !== -1) {
          trackingNo = desc.substring(colonIdx + 1).split(',')[0].trim();
        }

        if (!trackingNo) {
          throw new ExpectedError('NOC accepted the booking without a parcel number. Find the parcel in the NOC portal and link it to this order.');
        }
        bookedParcelNo = trackingNo;

        const slipUrl = apiResult.LabelURL || '';

        order.courierName = 'NOC Express';
        order.trackingNumber = trackingNo;
        order.nocParcelNo = trackingNo;
        order.nocThirdPartyNo = '';
        order.nocRemarks = '';
        order.nocLabelUrl = slipUrl;
        order.nocAccountId = portalKey;
        order.courierBookingStatus = 'booked';
        order.nocStatus = 'Booked';
        order.nocStatusTime = formattedNow;
        order.courierBookingDate = now;
        order.courierResponseDetails = apiResult;
        order.nocLastTrackedAt = null;

        // Update status to Shipped & convert draft if needed
        order.status = 'Shipped';
        order.isDraft = false;
        if (!Array.isArray(order.statusHistory)) order.statusHistory = [];
        order.statusHistory.push({ status: 'Shipped', timestamp: now });

        await saveOrderWithStock(order, { publishing: wasDraft });

        return {
          success: true,
          orderId: order.orderId,
          trackingNumber: trackingNo,
          labelUrl: slipUrl,
          status: 'Shipped',
        };
      } catch (err) {
        console.error(`NOC booking error for order ${order.orderId}:`, err.message);
        if (bookedParcelNo) {
          return {
            success: false,
            orderId: order.orderId,
            error: `Parcel ${bookedParcelNo} was booked at NOC, but this order could not be updated. Link that parcel to the order instead of booking again.`,
          };
        }
        const failure = toFailure(err, 'NOC booking details:', 'Could not finish the booking. Check the NOC portal before booking again.');
        return { ...failure, orderId: order.orderId };
      }
    });

    const results = await Promise.all(bookingPromises);

    results.forEach((r) => {
      if (r.success) {
        updatedOrders.push(r);
        if (r.trackingNumber) parcelNumbers.push(r.trackingNumber);
      } else {
        failedOrders.push(r);
      }
    });

    if (updatedOrders.length === 0) {
      const firstErr = failedOrders[0]?.error || 'Failed to book parcels with NOC Express.';
      return {
        success: false,
        error: `NOC Booking Failed: ${firstErr}`,
        failedOrders,
      };
    }

    // Revalidate caches
    try {
      updateTag(orderTags.all);
      updateTag(dashboardTags.all);
      revalidatePath('/admin/orders');
    } catch (revErr) {
      console.error('Error revalidating orders cache after NOC booking:', revErr);
    }

    const multiCnQuery = parcelNumbers.filter(Boolean).join(',');
    const multiLabelUrl = multiCnQuery
      ? `https://shipnoc.com/PrintAirWayBill.aspx?ParcelNo=${multiCnQuery}`
      : (updatedOrders[0]?.labelUrl || '');

    const accountLabel =
      portalKey === 'portal_2' ? 'Secondary Account (aamsaman)' : 'Main Account (unique items)';

    let message = `Successfully booked ${updatedOrders.length} order(s) individually with NOC Express (${accountLabel}).`;
    if (failedOrders.length > 0) {
      message += ` (${failedOrders.length} order(s) failed: ${failedOrders.map((f) => `${f.orderId} - ${f.error}`).join(', ')})`;
    }

    return {
      success: true,
      message,
      labelUrl: multiLabelUrl,
      parcelNumbers,
      portalKey,
      updatedOrders,
      failedOrders,
    };
  } catch (error) {
    return toFailure(error, 'Failed to book courier parcels:', 'Could not finish the booking. Check the NOC portal before booking again.');
  }
}

export async function linkCourierParcelAction(input = {}) {
  const { refusal } = await checkOrderEditor();
  if (refusal) return refusal;

  try {
    const validation = linkParcelSchema.safeParse(input);
    if (!validation.success) {
      const field = validation.error.issues[0].path[0];
      return {
        success: false,
        error: !field || field === 'orderId' || field === 'parcelNo'
          ? 'Order ID and Parcel Number are required to link.'
          : 'The parcel details are not valid.',
      };
    }
    const { orderId, parcelNo: cleanParcel, courierName, thirdPartyNo, portalKey, nocStatus, nocStatusTime } = validation.data;

    await mongooseConnect();
    const Order = (await import('@/models/Order')).default;
    const mongoose = (await import('mongoose')).default;

    const orConditions = [{ orderId }];
    if (toRecordId(orderId)) orConditions.push({ _id: new mongoose.Types.ObjectId(orderId) });

    const order = await Order.findOne({ $or: orConditions, isDeleted: { $ne: true } });

    if (!order) {
      return { success: false, error: 'Order not found.' };
    }

    if (isBankPaymentPending(order)) {
      return { success: false, error: BANK_PENDING_MESSAGE };
    }

    const wasDraft = order.isDraft === true;
    const now = new Date();
    const formattedNow =
      nocStatusTime ||
      formatFullDateTime(now);

    order.nocParcelNo = cleanParcel;
    order.trackingNumber = cleanParcel;
    order.courierName = courierName || 'NOC Express';
    order.nocThirdPartyNo = thirdPartyNo;
    order.nocAccountId = portalKey;
    order.nocLabelUrl = `https://shipnoc.com/PrintAirWayBill.aspx?ParcelNo=${cleanParcel}`;
    order.courierBookingStatus = 'booked';
    order.nocStatus = nocStatus || 'Booked';
    order.nocStatusTime = formattedNow;
    order.courierBookingDate = order.courierBookingDate || now;
    order.isDraft = false;

    if (['Draft', 'Pending', 'Order Confirmed', 'In Process', 'Packed'].includes(order.status)) {
      order.status = 'Shipped';
      if (!Array.isArray(order.statusHistory)) order.statusHistory = [];
      order.statusHistory.push({
        status: 'Shipped',
        timestamp: now,
        notes: `Linked with NOC Parcel #${cleanParcel} (${order.courierName})`,
      });
    }

    // Attempt instant live tracking lookup to populate timeline events
    try {
      const trackingData = await trackNocParcel(cleanParcel, portalKey);
      if (Array.isArray(trackingData) && trackingData.length > 0) {
        order.nocTrackingHistory = trackingData;
        const latest = trackingData[trackingData.length - 1];
        if (latest?.Status) {
          order.nocStatus = latest.Status;
          if (latest.StatusDate) order.nocStatusTime = latest.StatusDate;
          if (latest.Remarks) order.nocRemarks = latest.Remarks;
        }
      }
    } catch (trackErr) {
      console.warn(`[Link Parcel] Immediate tracking check failed for ${cleanParcel}:`, trackErr.message);
    }

    await saveOrderWithStock(order, { publishing: wasDraft });

    try {
      updateTag(orderTags.all);
      updateTag(dashboardTags.all);
      revalidatePath('/admin/orders');
      revalidatePath(`/admin/orders/${order._id}`);
    } catch (revErr) {
      console.error('Revalidation error:', revErr);
    }

    return {
      success: true,
      message: `Successfully linked order ${order.orderId} to NOC Parcel #${cleanParcel}.`,
      order: {
        orderId: order.orderId,
        nocParcelNo: order.nocParcelNo,
        trackingNumber: order.trackingNumber,
        courierName: order.courierName,
        nocThirdPartyNo: order.nocThirdPartyNo,
        nocStatus: order.nocStatus,
        status: order.status,
      },
    };
  } catch (error) {
    return toFailure(error, 'Error linking NOC parcel to order:', 'Failed to link parcel to order.');
  }
}

export async function addOrderNoteAction(id, note) {
  const { session, refusal } = await checkOrderEditor();
  if (refusal) return refusal;

  try {
    const noteText = String(note || '').trim();

    if (!noteText) {
      return { success: false, error: 'Note content cannot be empty.' };
    }

    await mongooseConnect();
    const Order = (await import('@/models/Order')).default;
    const OrderLog = (await import('@/models/OrderLog')).default;

    const recordId = toRecordId(id);
    const order = recordId && (await Order.findById(recordId).select('_id orderId').lean());
    if (!order) {
      return { success: false, error: 'Order not found.' };
    }

    const logEntry = await OrderLog.create({
      orderId: order._id,
      action: 'INTERNAL_NOTE',
      details: noteText,
      adminName: session?.user?.name || 'Staff Member',
      adminEmail: session?.user?.email || '',
    });

    revalidatePath(`/admin/orders/${recordId}`);

    return JSON.parse(JSON.stringify({
      success: true,
      message: 'Internal note added to order timeline.',
      log: {
        ...logEntry.toObject(),
        _id: logEntry._id.toString(),
        orderId: logEntry.orderId.toString(),
        createdAt: logEntry.createdAt.toISOString(),
      },
    }));
  } catch (err) {
    return toFailure(err, 'Failed to add order note:', 'Could not add the note. Please try again.');
  }
}

export async function refundOrderAction(orderId, { amount: requestedAmount, reason: requestedReason, method: requestedMethod, notes: requestedNotes } = {}) {
  const { session, refusal } = await checkOrderEditor();
  if (refusal) return refusal;

  try {
    const amount = Number(requestedAmount);
    const reason = String(requestedReason || 'Customer Refund').trim();
    const method = String(requestedMethod || 'COD Adjustment').trim();
    const notes = String(requestedNotes || '').trim();

    if (!amount || isNaN(amount) || amount <= 0) {
      return { success: false, error: 'A valid refund amount greater than 0 is required.' };
    }

    await mongooseConnect();
    const Order = (await import('@/models/Order')).default;
    const OrderLog = (await import('@/models/OrderLog')).default;

    const recordId = toRecordId(orderId);
    const order = recordId && (await Order.findById(recordId));
    if (!order) {
      return { success: false, error: 'Order not found.' };
    }

    const currentRefunded = Number(order.refundedAmount || 0);
    const maxRefundable = Math.max(0, Number(order.totalAmount || 0) - currentRefunded);

    if (amount > maxRefundable) {
      return {
        success: false,
        error: `Refund amount (Rs. ${amount.toLocaleString('en-PK')}) exceeds maximum refundable balance (Rs. ${maxRefundable.toLocaleString('en-PK')}).`,
      };
    }

    const newRefundedTotal = currentRefunded + amount;
    order.refundedAmount = newRefundedTotal;

    const refundEntry = {
      amount,
      reason,
      method,
      notes,
      processedBy: session?.user?.name || session?.user?.email || 'Staff',
      createdAt: new Date(),
    };

    if (!Array.isArray(order.refunds)) {
      order.refunds = [];
    }
    order.refunds.push(refundEntry);

    const isFullyRefunded = newRefundedTotal >= Number(order.totalAmount || 0);

    // Save only if no other refund was recorded since this order was read.
    order.$where = { refundedAmount: currentRefunded || { $in: [0, null] } };
    try {
      await order.save();
    } catch (error) {
      if (!['DocumentNotFoundError', 'VersionError'].includes(error.name)) throw error;
      return { success: false, error: 'Another refund was just recorded for this order. Refresh and check the balance.' };
    }

    // Log in order timeline
    const logDetails = `Processed ${isFullyRefunded ? 'Full' : 'Partial'} Refund of Rs. ${amount.toLocaleString('en-PK')} via ${method}. Reason: ${reason}.${notes ? ` Notes: ${notes}` : ''}`;
    const logEntry = await OrderLog.create({
      orderId: order._id,
      action: 'REFUND',
      details: logDetails,
      adminName: session?.user?.name || 'Staff Member',
      adminEmail: session?.user?.email || '',
    });

    updateTag(orderTags.all);
    updateTag(dashboardTags.all);

    return JSON.parse(JSON.stringify({
      success: true,
      message: `Refund of Rs. ${amount.toLocaleString('en-PK')} recorded successfully.`,
      refund: refundEntry,
      refundedAmount: newRefundedTotal,
      isFullyRefunded,
      log: {
        ...logEntry.toObject(),
        _id: logEntry._id.toString(),
        orderId: logEntry.orderId.toString(),
        createdAt: logEntry.createdAt.toISOString(),
      },
    }));
  } catch (err) {
    return toFailure(err, 'Failed to record refund:', 'Could not record the refund. Refresh and check the balance before trying again.');
  }
}
