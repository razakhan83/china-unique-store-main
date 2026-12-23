import { NextResponse } from 'next/server';

import { getProductsList, getSearchSuggestions } from '@/features/product/product-queries';

/** Live search box: shortcuts before typing, matching product cards while typing. */
export async function GET(request) {
  const { searchParams } = new URL(request.url);

  try {
    const query = String(searchParams.get('q') || '').trim().slice(0, 100);

    if (!query || searchParams.get('suggest') === '1') {
      const suggestions = await getSearchSuggestions();
      return NextResponse.json({ success: true, data: [], ...suggestions });
    }

    const limit = Math.min(12, Math.max(1, Number(searchParams.get('limit')) || 5));
    const { items } = await getProductsList({ search: query, limit });
    return NextResponse.json({ success: true, data: items });
  } catch (error) {
    console.error('Product search failed:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch search products' }, { status: 500 });
  }
}
