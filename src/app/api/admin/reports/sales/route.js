import { connection, NextResponse } from 'next/server';
import { buildSalesReportCsv, getSalesReport } from '@/features/order/order-sales-report';
import { requireApiAdmin } from '@/features/user/user-guards';

export async function GET(req) {
  // Depends on who is signed in, so it is never prerendered.
  await connection();
  try {
    const { error: authError } = await requireApiAdmin({ permission: 'viewReports' });
    if (authError) return authError;

    const { searchParams } = new URL(req.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const status = searchParams.get('status');
    const format = (searchParams.get('format') || 'csv').toLowerCase();

    const report = await getSalesReport({ startDate, endDate, status });

    if (format === 'json') {
      return NextResponse.json({ success: true, ...report });
    }

    const csvContent = buildSalesReportCsv(report);
    const filename = `sales-report-${startDate || 'all'}-to-${endDate || 'today'}.csv`;

    return new Response(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    console.error('[API] Sales Report Error:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
