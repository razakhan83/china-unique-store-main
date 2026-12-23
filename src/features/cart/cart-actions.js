'use server';

import { refresh } from 'next/cache';
import { z } from 'zod';
import { requireApiAdmin } from '@/features/user/user-guards';
import mongooseConnect from '@/lib/mongooseConnect';
import AbandonedCart from '@/models/AbandonedCart';

const updateStatusSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/),
  status: z.enum(['ABANDONED', 'RECOVERED', 'DISMISSED']),
});

export async function updateAbandonedCartStatusAction(id, status) {
  try {
    const { error: refusal } = await requireApiAdmin({ permission: 'editOrders' });
    if (refusal) return await refusal.json();

    const parsed = updateStatusSchema.safeParse({ id, status });
    if (!parsed.success) {
      return { success: false, error: 'Invalid parameters' };
    }

    await mongooseConnect();
    const updated = await AbandonedCart.findByIdAndUpdate(
      parsed.data.id,
      { $set: { status: parsed.data.status } },
      { new: true }
    );
    if (!updated) return { success: false, error: 'Cart not found' };

    refresh(); // the list is read uncached, so it has no tag

    return { success: true, data: JSON.parse(JSON.stringify(updated)) };
  } catch (error) {
    console.error('Failed to update abandoned cart:', error);
    return { success: false, error: 'Failed to update abandoned cart' };
  }
}
