import { NextResponse } from 'next/server';
import { connection } from 'next/server';
import { getServerSession } from 'next-auth';
import mongoose from 'mongoose';
import { authOptions } from '@/lib/auth';
import mongooseConnect from '@/lib/mongooseConnect';
import Order from '@/models/Order';
import Product from '@/models/Product';
import Review from '@/models/Review';
import User from '@/models/User';
import { normalizeEmail } from '@/lib/admin';
import { getAccountOrderFilter } from '@/lib/orderOwnership';

const MAX_GUEST_ORDERS = 50;

async function findProduct(productId) {
  await mongooseConnect();
  const fields = '_id slug Name';
  const byId = mongoose.Types.ObjectId.isValid(productId)
    ? await Product.findById(productId).select(fields).lean()
    : null;
  return byId || Product.findOne({ slug: productId }).select(fields).lean();
}

async function hasReviewed(email, productId) {
  const user = await User.findOne({ email }).select('_id').lean();
  return Boolean(user && (await Review.exists({ productId, userId: user._id })));
}

/** Orders this browser says it placed. Values become text, so they can never act as query operators. */
function parseGuestOrders(value) {
  try {
    const parsed = JSON.parse(value || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function GET(req) {
  await connection();
  try {
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get('productId');
    const orderId = searchParams.get('orderId');
    const secureToken = searchParams.get('secureToken');
    const guestOrdersParam = searchParams.get('guestOrders');

    if (!productId) {
      return NextResponse.json({ success: false, error: 'Product ID is required' }, { status: 400 });
    }

    // 1. Resolve product
    const [session, product] = await Promise.all([getServerSession(authOptions), findProduct(productId)]);
    if (!product) {
      return NextResponse.json({ success: true, canReview: false });
    }

    const productIdentifiers = Array.from(
      new Set([product._id.toString(), product.slug, productId].filter(Boolean))
    );

    // 2. If user is logged in
    if (session?.user?.email) {
      const email = normalizeEmail(session.user.email);
      const [alreadyReviewed, eligibleOrder] = await Promise.all([
        hasReviewed(email, product._id),
        Order.findOne({
          status: { $in: ['Delivered', 'delivered'] },
          items: {
            $elemMatch: {
              productId: { $in: productIdentifiers },
              isReviewed: { $ne: true }
            }
          },
          ...getAccountOrderFilter(email)
        }).select('_id orderId customerName').lean(),
      ]);

      if (alreadyReviewed) {
        return NextResponse.json({ success: true, canReview: false, alreadyReviewed: true });
      }

      return NextResponse.json({ 
        success: true, 
        canReview: !!eligibleOrder,
        orderId: eligibleOrder?.orderId || null,
        customerName: eligibleOrder?.customerName || null
      });
    }

    // 3. If guest / non-signed in user (Check via orderId & token or guestOrders list)
    const candidates = [{ orderId, secureToken }, ...parseGuestOrders(guestOrdersParam)]
      .filter((entry) => entry?.orderId && entry?.secureToken)
      .slice(0, MAX_GUEST_ORDERS)
      .map((entry) => ({ orderId: String(entry.orderId), secureToken: String(entry.secureToken) }));

    if (candidates.length > 0) {
      const deliveredOrders = await Order.find({
        $or: candidates,
        status: { $in: ['Delivered', 'delivered'] },
        items: {
          $elemMatch: {
            productId: { $in: productIdentifiers },
            isReviewed: { $ne: true }
          }
        }
      }).select('_id orderId secureToken customerName').lean();

      // Keep the order the browser listed them in.
      const deliveredOrder = candidates
        .map((entry) => deliveredOrders.find((order) => order.orderId === entry.orderId))
        .find(Boolean);

      if (deliveredOrder) {
        return NextResponse.json({
          success: true,
          canReview: true,
          isGuest: true,
          orderId: deliveredOrder.orderId,
          secureToken: deliveredOrder.secureToken,
          customerName: deliveredOrder.customerName
        });
      }
    }

    return NextResponse.json({ success: true, canReview: false });

  } catch (error) {
    console.error('Check review permission error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

