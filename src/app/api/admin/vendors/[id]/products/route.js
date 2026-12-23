import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';

import { authOptions } from '@/features/user/user-auth';
import { hasPermission } from '@/features/user/user-permissions';
import { getVendorProducts } from '@/features/vendor/vendor-queries';

export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!hasPermission(session, 'editProducts')) {
      return NextResponse.json({ success: false, error: 'Unauthorized Access' }, { status: 401 });
    }

    const { id } = await params;
    const { searchParams } = request.nextUrl;
    const products = await getVendorProducts(id, {
      mode: String(searchParams.get('mode') || '').trim().toLowerCase(),
      search: String(searchParams.get('search') || '').trim(),
    });
    if (!products) {
      return NextResponse.json({ success: false, error: 'Vendor not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: products });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
