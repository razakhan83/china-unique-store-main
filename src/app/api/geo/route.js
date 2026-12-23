import { NextResponse } from 'next/server';
import { locateVisitor } from '@/features/analytics/analytics-visitor-location';

export async function GET(request) {
  return NextResponse.json(await locateVisitor(request.headers, { recordVisit: false }));
}

export async function POST(request) {
  if (request.headers.get('x-visitor-tracker') !== '1') {
    return NextResponse.json({ error: 'Invalid visitor request' }, { status: 403 });
  }
  return NextResponse.json(await locateVisitor(request.headers, { recordVisit: true }));
}
