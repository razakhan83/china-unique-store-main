import 'server-only';

import { after } from 'next/server';
import { getServerSession } from 'next-auth';
import { sendOrderDeliveredEmail } from '@/features/order/order-delivered-email';
import { saveOrderWithStock } from '@/features/order/order-inventory';
import { transitionError, normalizeOrderStatus } from '@/features/order/order-status';
import { authOptions } from '@/features/user/user-auth';
import mongooseConnect from '@/lib/mongooseConnect';
import Order from '@/models/Order';
import OrderLog from '@/models/OrderLog';

/** The route handler calling this checks the 'editOrders' permission first. Returns { body, status }. */
export async function updateOrderFields(id, { status, courierName, trackingNumber, weight, manualCodAmount, sourceTag }) {
  await mongooseConnect();
  const order = await Order.findById(id);

  if (!order) {
    return { status: 404, body: { success: false, error: 'Order not found' } };
  }

  const nextStatus = status !== undefined ? normalizeOrderStatus(status) : undefined;
  const hasStatusChanged = nextStatus !== undefined && nextStatus !== order.status;
  const oldStatus = order.status;
  const wasDraft = order.isDraft === true;

  if (nextStatus !== undefined) {
    const problem = String(status ?? '').trim() ? transitionError(order, nextStatus) : 'Invalid order status';
    if (problem) {
      return { status: 400, body: { success: false, error: problem } };
    }
    order.status = nextStatus;
    order.isDraft = false;
    
    if (hasStatusChanged) {
      if (!order.statusHistory) order.statusHistory = [];
      order.statusHistory.push({ status: nextStatus, timestamp: new Date() });
    }
  }
  if (courierName !== undefined) order.courierName = courierName;
  if (trackingNumber !== undefined) order.trackingNumber = trackingNumber;
  if (weight !== undefined) order.weight = weight;
  if (sourceTag !== undefined) order.sourceTag = String(sourceTag || '').trim();
  if (manualCodAmount !== undefined) {
    if (manualCodAmount === '' || manualCodAmount === null) {
      order.manualCodAmount = undefined;
    } else {
      order.manualCodAmount = Number(manualCodAmount);
    }
  }

  await saveOrderWithStock(order, { publishing: wasDraft });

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
    } else if (trackingNumber !== undefined) {
      action = 'TRACKING_UPDATE';
      details = `Tracking Number updated to ${trackingNumber}`;
    }

    await OrderLog.create({
      orderId: order._id,
      action,
      details,
      previousStatus: hasStatusChanged ? (wasDraft ? 'Draft' : oldStatus) : undefined,
      newStatus: hasStatusChanged ? order.status : undefined,
      adminName: session?.user?.name,
      adminEmail: session?.user?.email,
    });
  } catch (logError) {
    console.error('Failed to create API order log:', logError);
  }

  if (hasStatusChanged && nextStatus === 'Delivered' && order.customerEmail) {
    after(async () => {
      await sendOrderDeliveredEmail({ order });
    });
  }

  return { body: { success: true, data: order } };
}
