import { NextResponse } from 'next/server';
import { getCategoryList } from '@/features/category/category-queries';

// GET all categories - sorted by sortOrder then name
export async function GET() {
  try {
    const categories = await getCategoryList();
    return NextResponse.json(
      { success: true, count: categories.length, data: categories },
      { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600' } },
    );
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
