import { NextResponse } from 'next/server';
import { getPublicSettings } from '@/features/settings/settings-document';

// Public (used by the 404 page to look up redirects).
export async function GET() {
  try {
    return NextResponse.json(
      { success: true, data: await getPublicSettings() },
      { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600' } },
    );
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
