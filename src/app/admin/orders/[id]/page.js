import { notFound } from 'next/navigation';
import { connection } from 'next/server';

import { getOrderById, getOrderLogs, getCustomerOtherOrders, getAdminSettings } from '@/lib/data';
import { trackNocParcel } from '@/lib/nocCourier';
import { requireAdmin } from '@/lib/requireAdmin';
import OrderDetailView from './OrderDetailView';

export async function generateMetadata({ params }) {
  const { id } = await params;
  return {
    title: `Order Details - Admin | China Unique`,
  };
}

/** Live courier events. The courier's server can take seconds, so the page does not wait for this. */
async function loadCourierEvents(order) {
  const trackingNumber = (order.nocParcelNo || order.trackingNumber || order.nocThirdPartyNo || '').trim();
  if (!trackingNumber) return [];

  try {
    const result = await trackNocParcel(trackingNumber, order.nocAccountId || 'portal_1');
    return result?.Response === 'success' && Array.isArray(result?.detail) ? result.detail : [];
  } catch {
    return []; // The timeline falls back to the last saved courier status.
  }
}

export default async function AdminOrderDetailPage({ params }) {
  await connection();
  await requireAdmin({ permission: 'viewOrders' });
  const { id } = await params;

  const [order, logs, settings] = await Promise.all([
    getOrderById(id),
    getOrderLogs(id),
    getAdminSettings(),
  ]);

  if (!order) {
    notFound();
  }

  const courierEventsPromise = loadCourierEvents(order);

  // Fetch other orders by this customer phone number
  const customerOtherOrders = await getCustomerOtherOrders(order.customerPhone, order._id);

  return (
    <OrderDetailView
      order={order}
      logs={logs}
      customerOtherOrders={customerOtherOrders}
      courierEventsPromise={courierEventsPromise}
      enableSecondaryNoc={settings?.enableSecondaryNoc === true}
    />
  );
}
