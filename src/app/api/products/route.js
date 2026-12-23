import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';

import { getProductRecordsPage } from '@/features/product/product-queries';
import { authOptions } from '@/features/user/user-auth';

const DEFAULT_LIMIT = 24;
const MAX_LIMIT = 100;

/** Product search with ?search=, ?limit= and ?page=. Only admins also get products hidden from the store. */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    const { searchParams } = new URL(request.url);

    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const requestedLimit = parseInt(searchParams.get('limit') ?? DEFAULT_LIMIT, 10);
    const limit = requestedLimit > 0 ? Math.min(MAX_LIMIT, requestedLimit) : DEFAULT_LIMIT;

    const result = await getProductRecordsPage({
      search: searchParams.get('search') || '',
      page,
      limit,
      includeHidden: Boolean(session?.user?.isAdmin),
    });
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
