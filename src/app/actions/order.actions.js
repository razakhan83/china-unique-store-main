'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { cookies, headers } from 'next/headers';
import { after } from 'next/server';

import { getConfiguredAdminEmails, normalizeEmail, normalizePhone, getPhoneRegex } from '@/lib/admin';
import { authOptions } from '@/lib/auth';
import mongooseConnect from '@/lib/mongooseConnect';
import { submitOrderSchema, draftOrderSchema, updateOrderSchema, trackGuestOrderSchema, linkOrdersSchema } from '@/lib/validation';
import { buildOrderItemsWithSourcing, calculateOrderTotal, CheckoutError } from '@/lib/orderFulfillment';
import { releaseOrderStock, releaseReservedItems, reserveStockForCheckout, syncOrderStock } from '@/lib/inventory';
import { hasPermission } from '@/lib/permissions';
import { checkRateLimit } from '@/lib/rateLimit';
import { getResendClient } from '@/lib/email';
import { sendOrderDeliveredEmail } from '@/lib/orderDeliveredEmail';
import { getInitialPaymentStatus, getPaymentMethodLabel, PAYMENT_METHODS, PAYMENT_STATUSES, resolvePaymentMethod } from '@/lib/payment';
import { calculateCheckoutPricing } from '@/lib/checkoutPricing';
import { validateCouponLogic } from '@/lib/couponValidation';
import { getAccountOrderFilter, getPhoneClaimFilter, GUEST_ORDERS_COOKIE, parseGuestOrderIds } from '@/lib/orderOwnership';
import { getStoreSettings } from '@/lib/data';
import { DEFAULT_ORDER_STATUS, getOrderStatusQueryValue, isValidOrderStatus, normalizeOrderStatus } from '@/lib/order-status';
import { getSiteUrlFromHeaders } from '@/lib/siteUrl';
import { createWhatsAppUrl } from '@/lib/whatsapp';
import { sendPurchaseTrackingEvents } from '@/lib/trackingServer';
import { generateOrderEmailHtml, generateCustomerOrderConfirmationHtml, generateCustomerOrderDeliveredHtml, getEmailBranding } from '@/lib/emailTemplates';
import { getEmailInlineAttachments } from '@/lib/emailInlineAssets';
import { getServerSession } from 'next-auth';
import { SITE_NAME } from '@/lib/siteSeo';

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

// Every admin action in this file changes orders.
async function assertAdmin() {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, 'editOrders')) {
    throw new Error('Unauthorized access');
  }
  return session;
}

// Within 10 minutes. Mobile networks share IP addresses, so the address limit is generous.
const MAX_ORDERS_PER_ADDRESS = 15;
const MAX_ORDERS_PER_PHONE = 3;

function makeOrderId() {
  return `ORD-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
}

function normalizeSourceTag(value) {
  return String(value || '').trim();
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
      console.log(`Admin email notification triggered for ${order.orderId}:`, adminEmailResult);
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
      console.log(`Customer 'Thank You' email triggered for ${order.orderId}:`, customerEmailResult);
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
      if (validationResult.success) {
        appliedCoupon = validationResult.coupon;
      }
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
    const orderItems = await reserveStockForCheckout(normalizedItems);

    // Create Order record with idempotency guard
    let order;
    try {
      order = await Order.create({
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
    } catch (createErr) {
      await releaseReservedItems(orderItems);
      if (createErr?.code === 11000 && idempotencyKey) {
        const existing = await Order.findOne({ idempotencyKey }).lean();
        if (existing) {
          return {
            success: true,
            orderId: existing.orderId,
            orderRecordId: String(existing._id),
            secureToken: existing.secureToken || '',
            totalAmount: existing.totalAmount,
            paymentMethod: resolvePaymentMethod(existing),
            duplicate: true,
          };
        }
      }
      throw createErr;
    }

    if (appliedCoupon) {
      await Coupon.findByIdAndUpdate(appliedCoupon._id, { $inc: { usedCount: 1 } });
    }

    after(async () => {
      try {
        const Invoice = (await import('@/models/Invoice')).default;
        const { getNextInvoiceNumberAction } = await import('@/app/actions/invoice.actions');
        const invoiceNumber = await getNextInvoiceNumberAction();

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
        revalidateTag('orders');
        revalidateTag('admin-dashboard');
        for (const item of normalizedItems) {
          if (item.slug) {
            revalidateTag(`product-${item.slug}`);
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

    try {
      const existingGuestIds = parseGuestOrderIds(cookieStore.get(GUEST_ORDERS_COOKIE)?.value);
      if (!existingGuestIds.includes(order.orderId)) {
        existingGuestIds.push(order.orderId);
      }
      cookieStore.set(GUEST_ORDERS_COOKIE, existingGuestIds.slice(-20).join(','), {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        maxAge: 30 * 24 * 60 * 60,
      });
    } catch {
      // Ignore cookie setting failures in non-standard runtimes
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
    console.error('submitOrderAction failed:', error);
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
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return null;

  await mongooseConnect();
  const Order = (await import('@/models/Order')).default;

  const lastOrder = await Order.findOne(getAccountOrderFilter(session.user.email))
    .sort({ createdAt: -1 })
    .lean();

  if (!lastOrder) return null;

  return {
    phone: lastOrder.customerPhone || '',
    address: lastOrder.customerAddress || '',
    addressOnly: lastOrder.customerAddress || '',
    city: lastOrder.customerCity || '',
    landmark: lastOrder.landmark || '',
  };
}

export async function syncCartPricingAction(items) {
  try {
    await mongooseConnect();

    const requestedItems = Array.isArray(items) ? items : [];
    const normalizedItems = await buildOrderItemsWithSourcing(requestedItems);

    return {
      success: true,
      items: normalizedItems.map((item) => ({
        id: item.productId,
        slug: item.productId,
        _id: item.productId,
        Name: item.name,
        Price: item.price,
        discountedPrice: null,
        isDiscounted: false,
        Images: item.image ? [{ url: item.image }] : [],
        quantity: item.quantity,
      })),
    };
  } catch (error) {
    console.error('syncCartPricingAction failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unable to refresh cart pricing right now.',
    };
  }
}

export async function linkOrdersAction(phone) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return { success: false, message: 'You must be signed in to link orders to your account.' };
  }

  const validation = linkOrdersSchema.safeParse({ phone });
  if (!validation.success) {
    return { success: false, message: validation.error.issues?.[0]?.message || 'Validation failed' };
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
      message: 'No guest orders found from this session to link, but your phone has been saved to your profile.',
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
      message: 'No unlinked orders from this session matched this phone number, but your phone has been saved to your profile.'
    };
  }
}

export async function trackGuestOrderAction(input = {}) {
  const validation = trackGuestOrderSchema.safeParse(input);
  if (!validation.success) {
    return { success: false, message: validation.error.issues?.[0]?.message || 'Validation failed' };
  }
  
  const safeOrderId = validation.data.orderId.toUpperCase();
  const normalizedPhone = validation.data.phone;

  await mongooseConnect();
  const Order = (await import('@/models/Order')).default;

  const phoneRegex = getPhoneRegex(normalizedPhone);
  if (!phoneRegex) {
    return { success: false, message: 'Enter a valid phone number.' };
  }

  const order = await Order.findOne({
    orderId: safeOrderId,
    customerPhone: { $regex: phoneRegex },
  }).select('_id secureToken').lean();

  if (!order?._id) {
    return { success: false, message: 'We could not find an order matching those details.' };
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
  await assertAdmin();

  const validation = draftOrderSchema.safeParse(input);
  if (!validation.success) {
    return { success: false, error: validation.error.issues?.[0]?.message || 'Validation failed' };
  }
  const validatedData = validation.data;

  await mongooseConnect();
  const Order = (await import('@/models/Order')).default;
  const OrderLog = (await import('@/models/OrderLog')).default;

  try {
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
      throw new Error('Unable to calculate a valid draft order total.');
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
        const { getNextInvoiceNumberAction } = await import('@/app/actions/invoice.actions');
        const invoiceNumber = await getNextInvoiceNumberAction();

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

    revalidateTag('orders');
    revalidateTag('admin-dashboard');
    revalidatePath('/admin/orders');

    return { success: true, data: JSON.parse(JSON.stringify(order)) };
  } catch (error) {
    console.error('Failed to create draft order:', error);
    return { success: false, error: error.message };
  }
}

export async function updateOrderAction(id, updates) {
  await assertAdmin();
  
  const validation = updateOrderSchema.safeParse(updates);
  if (!validation.success) {
    return { success: false, error: validation.error.issues?.[0]?.message || 'Validation failed' };
  }
  const validatedData = validation.data;

  await mongooseConnect();
  const Order = (await import('@/models/Order')).default;
  const OrderLog = (await import('@/models/OrderLog')).default;

  try {
    const order = await Order.findById(id);
    if (!order) {
      throw new Error('Order not found');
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
      if (!isValidOrderStatus(nextStatus)) {
        throw new Error('Invalid order status');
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
      // Give back what the old lines held; the new lines take stock after saving.
      await releaseOrderStock(order._id);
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

    await order.save();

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

    await syncOrderStock(order._id, { publishing: wasDraft });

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

    revalidateTag('orders');
    revalidateTag('admin-dashboard');
    revalidatePath('/admin/orders');

    return { success: true, data: JSON.parse(JSON.stringify(order)) };
  } catch (error) {
    console.error('Failed to update order:', error);
    return { success: false, error: error.message };
  }
}

export async function bulkUpdateOrderStatusAction({
  orderIds = [],
  nextStatus,
  allowedCurrentStatuses = [],
  logReason = '',
} = {}) {
  await assertAdmin();
  await mongooseConnect();
  const Order = (await import('@/models/Order')).default;
  const OrderLog = (await import('@/models/OrderLog')).default;

  try {
    const normalizedIds = Array.from(
      new Set(
        (Array.isArray(orderIds) ? orderIds : [])
          .map((value) => String(value || '').trim())
          .filter(Boolean)
      )
    );

    if (normalizedIds.length === 0) {
      throw new Error('Select at least one order');
    }

    const normalizedNextStatus = normalizeOrderStatus(nextStatus);
    if (!isValidOrderStatus(normalizedNextStatus)) {
      throw new Error('Invalid order status');
    }

    const normalizedAllowedStatuses = Array.from(
      new Set(
        (Array.isArray(allowedCurrentStatuses) ? allowedCurrentStatuses : [])
          .map((status) => normalizeOrderStatus(status))
          .filter(Boolean)
      )
    );

    const session = await getServerSession(authOptions);
    const orders = await Order.find({ _id: { $in: normalizedIds } });
    const blockedOrders = [];
    const updatedOrders = [];
    const logs = [];

    for (const order of orders) {
      const currentStatus = normalizeOrderStatus(order.status);
      const wasDraft = order.isDraft === true;

      if (
        normalizedAllowedStatuses.length > 0 &&
        !normalizedAllowedStatuses.some((status) => {
          const queryValue = getOrderStatusQueryValue(status);
          if (typeof queryValue === 'string') {
            return currentStatus === queryValue;
          }
          return Array.isArray(queryValue?.$in) && queryValue.$in.includes(order.status);
        })
      ) {
        blockedOrders.push({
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
      await order.save();
      await syncOrderStock(order._id, { publishing: wasDraft });

      updatedOrders.push(order._id.toString());
      logs.push({
        orderId: order._id,
        action: 'STATUS_CHANGE',
        details:
          logReason ||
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
              { orderId: { $in: orders.map((o) => o.orderId).filter(Boolean) } },
              { _id: { $in: orders.map((o) => o.invoiceId).filter(Boolean) } },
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

    if (normalizedNextStatus === 'Delivered' && orders.length > 0) {
      after(async () => {
        for (const order of orders) {
          if (order.customerEmail) {
            await sendOrderDeliveredEmail({ order });
          }
        }
      });
    }

    revalidateTag('orders');
    revalidateTag('admin-dashboard');
    revalidatePath('/admin/orders');

    return {
      success: true,
      updatedCount: updatedOrders.length,
      updatedOrderIds: updatedOrders,
      blockedOrders,
    };
  } catch (error) {
    console.error('Failed to bulk update orders:', error);
    return { success: false, error: error.message };
  }
}

export async function deleteOrderAction(id) {
  await assertAdmin();
  await mongooseConnect();
  const Order = (await import('@/models/Order')).default;
  const OrderLog = (await import('@/models/OrderLog')).default;

  try {
    const order = await Order.findById(id);
    if (!order) return { success: false, error: 'Order not found.' };
    if (order.isDeleted) return { success: false, error: 'Order is already in trash.' };

    order.isDeleted = true;
    order.deletedAt = new Date();
    await order.save();
    await syncOrderStock(order._id);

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

    revalidateTag('orders');
    revalidateTag('admin-dashboard');
    revalidatePath('/admin/orders');
    return { success: true };
  } catch (error) {
    console.error('Failed to delete order:', error);
    return { success: false, error: error.message };
  }
}

export async function bulkDeleteOrdersAction(orderIds) {
  await assertAdmin();
  await mongooseConnect();
  const Order = (await import('@/models/Order')).default;
  const OrderLog = (await import('@/models/OrderLog')).default;
  const Invoice = (await import('@/models/Invoice')).default;

  try {
    if (!Array.isArray(orderIds) || orderIds.length === 0) {
      return { success: false, error: 'No orders specified for deletion.' };
    }

    const mongoose = (await import('mongoose')).default;
    const validObjectIds = orderIds
      .filter((id) => mongoose.Types.ObjectId.isValid(id) && String(id).length === 24)
      .map((id) => new mongoose.Types.ObjectId(id));
    const stringIds = orderIds.map(String);

    const query = {
      $or: [
        { _id: { $in: validObjectIds } },
        { orderId: { $in: stringIds } },
      ],
      isDeleted: { $ne: true },
    };

    const targetOrders = await Order.find(query).select('_id orderId invoiceId invoiceNumber').lean();
    if (targetOrders.length === 0) {
      return { success: true, count: 0, message: 'No matching active orders to delete.' };
    }

    const matchedIds = targetOrders.map((o) => o._id);
    const now = new Date();

    await Order.updateMany(
      { _id: { $in: matchedIds } },
      { $set: { isDeleted: true, deletedAt: now } }
    );
    for (const orderRecordId of matchedIds) {
      await syncOrderStock(orderRecordId);
    }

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

    revalidateTag('orders');
    revalidateTag('admin-dashboard');
    revalidatePath('/admin/orders');

    return {
      success: true,
      count: targetOrders.length,
      deletedIds: matchedIds.map(String),
      message: `Moved ${targetOrders.length} order(s) to Trash.`,
    };
  } catch (error) {
    console.error('Failed to bulk delete orders:', error);
    return { success: false, error: error.message };
  }
}

export async function restoreOrderAction(id) {
  await assertAdmin();
  await mongooseConnect();
  const Order = (await import('@/models/Order')).default;
  const OrderLog = (await import('@/models/OrderLog')).default;

  try {
    const order = await Order.findById(id);
    if (!order) return { success: false, error: 'Order not found.' };

    order.isDeleted = false;
    order.deletedAt = null;
    await order.save();
    await syncOrderStock(order._id);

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

    revalidateTag('orders');
    revalidateTag('admin-dashboard');
    revalidatePath('/admin/orders');
    return { success: true };
  } catch (error) {
    console.error('Failed to restore order:', error);
    return { success: false, error: error.message };
  }
}

export async function hardDeleteOrderAction(id) {
  await assertAdmin();
  await mongooseConnect();
  const Order = (await import('@/models/Order')).default;

  try {
    const order = await Order.findById(id);
    if (!order) return { success: false, error: 'Order not found.' };
    order.isDeleted = true;
    await order.save();
    await syncOrderStock(order._id);
    await Order.deleteOne({ _id: id });

    revalidateTag('orders');
    revalidateTag('admin-dashboard');
    revalidatePath('/admin/orders');
    return { success: true };
  } catch (error) {
    console.error('Failed to permanently delete order:', error);
    return { success: false, error: error.message };
  }
}

export async function emptyTrashAction() {
  await assertAdmin();
  await mongooseConnect();
  const Order = (await import('@/models/Order')).default;

  try {
    for (const trashed of await Order.find({ isDeleted: true }).select('_id').lean()) {
      await syncOrderStock(trashed._id);
    }
    const result = await Order.deleteMany({ isDeleted: true });
    revalidateTag('orders');
    revalidateTag('admin-dashboard');
    revalidatePath('/admin/orders');
    return { success: true, deletedCount: result.deletedCount || 0 };
  } catch (error) {
    console.error('Failed to empty trash:', error);
    return { success: false, error: error.message };
  }
}

export async function markBankPaymentReceivedAction(id) {
  const session = await assertAdmin();
  await mongooseConnect();
  const Order = (await import('@/models/Order')).default;
  const OrderLog = (await import('@/models/OrderLog')).default;

  try {
    // Conditional update: clicking twice, or two staff at once, records one payment.
    const order = await Order.findOneAndUpdate(
      { _id: id, isDeleted: { $ne: true }, paymentStatus: PAYMENT_STATUSES.PENDING_BANK },
      { $set: { paymentStatus: PAYMENT_STATUSES.PAID } },
      { returnDocument: 'after' },
    ).lean();
    if (!order) {
      return { success: false, error: 'This order has no bank payment waiting for verification.' };
    }

    await OrderLog.create({
      orderId: order._id,
      action: 'PAYMENT_RECEIVED',
      details: 'Bank payment marked as received',
      adminName: session?.user?.name,
      adminEmail: session?.user?.email,
    });

    try {
      const Invoice = (await import('@/models/Invoice')).default;
      const invoice = await Invoice.findOne({
        $or: [{ orderRef: order._id }, ...(order.invoiceId ? [{ _id: order.invoiceId }] : [])],
        isDeleted: false,
      }).select('_id balanceDue').lean();
      if (invoice && invoice.balanceDue > 0) {
        const { recordPaymentAction } = await import('@/app/actions/invoice.actions');
        await recordPaymentAction({
          invoiceId: String(invoice._id),
          amount: invoice.balanceDue,
          paymentMode: 'Bank Transfer',
          notes: `Bank deposit verified for ${order.orderId}`,
        });
      }
    } catch (invoiceError) {
      console.error('Payment saved, but the linked invoice could not be updated:', invoiceError);
    }

    revalidateTag('orders');
    revalidateTag('admin-dashboard');
    revalidatePath('/admin/orders');
    revalidatePath(`/admin/orders/${order._id}`);

    return { success: true, paymentStatus: order.paymentStatus };
  } catch (error) {
    console.error('Failed to mark bank payment received:', error);
    return { success: false, error: 'Could not save the payment. Please try again.' };
  }
}
