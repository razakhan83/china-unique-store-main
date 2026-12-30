import { NextResponse } from 'next/server';
import { getSavedCoverPhotos } from '@/features/home/home-config';

export async function GET() {
  try {
    return NextResponse.json(
      { success: true, data: await getSavedCoverPhotos() },
      { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600' } },
    );
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
