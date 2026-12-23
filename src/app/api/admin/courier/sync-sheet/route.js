import { NextResponse } from 'next/server';
import { parseNocSheet, syncNocSheetRows } from '@/features/order/order-courier-sync';
import { requireApiAdmin } from '@/features/user/user-guards';

export async function POST(request) {
  const auth = await requireApiAdmin({ mutation: true, permission: 'editOrders' });
  if (auth.error) return auth.error;

  try {
    const contentType = request.headers.get('content-type') || '';
    let parsedRows = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file');

      if (!file) {
        return NextResponse.json({ success: false, error: 'No file provided' }, { status: 400 });
      }

      parsedRows = await parseNocSheet(file);
      if (!parsedRows) {
        return NextResponse.json({ success: false, error: 'Empty Excel file' }, { status: 400 });
      }
    } else {
      // JSON payload (e.g. pasted rows or manual array)
      const body = await request.json();
      parsedRows = Array.isArray(body.rows) ? body.rows : [];
    }

    const { body, status } = await syncNocSheetRows(parsedRows);
    return NextResponse.json(body, { status });
  } catch (error) {
    if (error?.digest?.startsWith('NEXT_')) throw error;
    console.error('Error syncing NOC sheet:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Server error syncing sheet' },
      { status: 500 }
    );
  }
}
