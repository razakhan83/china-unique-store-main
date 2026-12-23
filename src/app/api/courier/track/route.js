import { NextResponse } from 'next/server';
import { trackParcel } from '@/features/order/order-tracking';
import { checkRateLimit } from '@/lib/rateLimit';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const trackingNumber = searchParams.get('trackingNumber') || searchParams.get('parcelNo');
    const orderId = searchParams.get('orderId');
    const portalKeyParam = searchParams.get('portalKey');
    const forceRefresh = searchParams.get('force') === 'true';

    // 1. Rate Limiting per IP (20 requests / minute)
    const forwardedFor = request.headers.get('x-forwarded-for');
    const clientIp = forwardedFor ? forwardedFor.split(',')[0].trim() : (request.headers.get('x-real-ip') || 'anonymous');
    const rateLimit = checkRateLimit(`courier_track_${clientIp}`, { limit: 20, windowMs: 60000 });

    if (!rateLimit.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many tracking requests. Please slow down and try again shortly.' },
        {
          status: 429,
          headers: {
            'Retry-After': String(rateLimit.resetInSeconds),
            'X-RateLimit-Limit': '20',
            'X-RateLimit-Remaining': String(rateLimit.remaining),
          },
        }
      );
    }

    const { body, status } = await trackParcel({ trackingNumber, orderId, portalKeyParam, forceRefresh });
    return NextResponse.json(body, { status });
  } catch (error) {
    if (error?.digest?.startsWith('NEXT_')) {
      throw error;
    }
    console.error('Error in courier track API:', error);
    return NextResponse.json(
      { success: false, error: 'Server error tracking courier parcel' },
      { status: 500 }
    );
  }
}
