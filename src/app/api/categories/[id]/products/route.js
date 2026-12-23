import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { getCategoryShowcaseProducts } from '@/features/category/category-queries';
import { authOptions } from '@/features/user/user-auth';
import { hasPermission } from '@/features/user/user-permissions';

export async function GET(req, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!hasPermission(session, 'viewProducts')) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    if (!id) {
      return NextResponse.json({ success: false, error: 'Category ID is required' }, { status: 400 });
    }

    const { searchParams } = new URL(req.url);
    const result = await getCategoryShowcaseProducts(id, String(searchParams.get('q') || '').trim());
    if (!result) {
      return NextResponse.json({ success: false, error: 'Category not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: result.products, category: result.category });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
