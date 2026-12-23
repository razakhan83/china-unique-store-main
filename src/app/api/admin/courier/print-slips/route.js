import { NextResponse } from 'next/server';
import { getParcelNumbers } from '@/features/order/order-courier-parcels';
import { requireApiAdmin } from '@/features/user/user-guards';

export async function GET(request) {
  const auth = await requireApiAdmin({ requireRealAdmin: true, permission: 'viewOrders' });
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(request.url);
    const orderIdsParam = searchParams.get('orderIds') || '';

    const orderIdList = orderIdsParam
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (orderIdList.length === 0) {
      return new Response('No order IDs provided.', { status: 400 });
    }

    const validParcelNumbers = await getParcelNumbers(orderIdList);
    if (!validParcelNumbers) {
      return new Response('No matching orders found.', { status: 404 });
    }

    if (validParcelNumbers.length === 0) {
      return new Response(
        `<html><body style="font-family:system-ui,sans-serif;padding:30px;text-align:center;">
          <h2>No NOC Tracking Numbers Found</h2>
          <p>Selected orders have not been booked with NOC Express yet. Please book them first.</p>
        </body></html>`,
        { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      );
    }

    // Direct redirect to NOC official multi-airwaybill page containing all selected slips
    const multiCnQuery = validParcelNumbers.join(',');
    const nocDirectUrl = `https://shipnoc.com/PrintAirWayBill.aspx?ParcelNo=${multiCnQuery}`;

    return NextResponse.redirect(nocDirectUrl, { status: 302 });
  } catch (error) {
    console.error('Error generating print slips:', error);
    return new Response(`Error generating print slips: ${error.message}`, { status: 500 });
  }
}
