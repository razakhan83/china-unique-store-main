import { NextResponse } from 'next/server';

import { getEditableProduct } from '@/features/product/product-queries';

export async function GET(_request, { params }) {
  try {
    const { id } = await params;
    const product = await getEditableProduct(id);

    if (!product) {
      return NextResponse.json({ success: false, message: 'Product not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: product });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
