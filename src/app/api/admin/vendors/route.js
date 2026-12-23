import { NextResponse } from 'next/server';

import { requireApiAdmin } from '@/features/user/user-guards';
import { getVendors } from '@/features/vendor/vendor-queries';

export async function GET() {
  try {
    const auth = await requireApiAdmin({ requireRealAdmin: true, permission: 'viewProducts' });
    if (auth.error) return auth.error;
    return NextResponse.json({
      success: true,
      data: await getVendors(),
    });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
