import { NextResponse } from 'next/server';
import { updateOrderFields } from '@/features/order/order-admin-update';
import { requireApiAdmin } from '@/features/user/user-guards';

export async function PATCH(req, { params }) {
  try {
    const auth = await requireApiAdmin({ permission: 'editOrders' });
    if (auth.error) return auth.error;
    const { id } = await params;

    const { body, status } = await updateOrderFields(id, await req.json());
    return NextResponse.json(body, { status });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
