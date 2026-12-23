import 'server-only';

import { escapeRegex } from '@/lib/escapeRegex';
import mongooseConnect from '@/lib/mongooseConnect';
import AbandonedCart from '@/models/AbandonedCart';

// Customer contact details: callers check the 'viewOrders' permission first.

export async function getAbandonedCarts() {
  await mongooseConnect();

  const carts = await AbandonedCart.find()
    .sort({ updatedAt: -1 })
    .limit(100)
    .lean();

  return carts.map((cart) => ({
    ...cart,
    _id: String(cart._id),
    items: (cart.items || []).map((item) => ({ ...item, _id: String(item._id) })),
    createdAt: cart.createdAt?.toISOString(),
    updatedAt: cart.updatedAt?.toISOString(),
    lastActiveAt: cart.lastActiveAt?.toISOString(),
  }));
}

export async function searchAbandonedCarts({ status, search }) {
  await mongooseConnect();

  const query = {};
  if (status !== 'all') {
    query.status = status.toUpperCase();
  }
  if (search) {
    const pattern = escapeRegex(search.trim());
    query.$or = [
      { phone: { $regex: pattern, $options: 'i' } },
      { name: { $regex: pattern, $options: 'i' } },
      { email: { $regex: pattern, $options: 'i' } },
      { city: { $regex: pattern, $options: 'i' } },
    ];
  }

  const carts = await AbandonedCart.find(query)
    .sort({ updatedAt: -1 })
    .limit(100)
    .lean();

  return carts;
}
