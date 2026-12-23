import { NextResponse } from 'next/server';
import { deleteFeedbackEntries } from '@/features/feedback/feedback-bulk-delete';
import { searchFeedback } from '@/features/feedback/feedback-queries';
import { requireApiAdmin } from '@/features/user/user-guards';

export async function GET(req) {
  try {
    const { error } = await requireApiAdmin({ requireRealAdmin: true, permission: 'viewCustomers' });
    if (error) return error;

    const { searchParams } = new URL(req.url);
    const result = await searchFeedback({
      search: (searchParams.get('search') || '').trim(),
      status: searchParams.get('status') || 'all',
      type: searchParams.get('type') || 'all',
      rating: searchParams.get('rating') || 'all',
      page: Math.max(1, parseInt(searchParams.get('page') || '1', 10)),
      limit: Math.max(1, Math.min(100, parseInt(searchParams.get('limit') || '25', 10))),
    });

    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    console.error('Error fetching admin feedbacks:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to fetch feedback' },
      { status: 500 }
    );
  }
}

export async function DELETE(req) {
  try {
    const { error } = await requireApiAdmin({ mutation: true, permission: 'viewCustomers' });
    if (error) return error;

    const { ids } = await req.json().catch(() => ({}));
    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ success: false, error: 'No IDs provided' }, { status: 400 });
    }

    await deleteFeedbackEntries(ids);
    return NextResponse.json({ success: true, message: `Deleted ${ids.length} feedback entries.` });
  } catch (err) {
    console.error('Error deleting feedbacks:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to delete feedbacks' },
      { status: 500 }
    );
  }
}
