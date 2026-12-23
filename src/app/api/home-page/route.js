import { NextResponse } from 'next/server';
import { getSavedHomePage } from '@/features/home/home-config';

export async function GET() {
  try {
    return NextResponse.json({ success: true, data: await getSavedHomePage() });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
