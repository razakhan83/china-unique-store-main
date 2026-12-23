import { NextResponse } from 'next/server';

import { importProductsFromFile } from '@/features/product/product-bulk-import';
import { requireApiAdmin } from '@/features/user/user-guards';

export async function POST(req) {
    try {
        const auth = await requireApiAdmin({ mutation: true, permission: 'editProducts' });
        if (auth.error) return auth.error;

        const formData = await req.formData();
        const file = formData.get('file');
        if (!file) {
            return NextResponse.json({ success: false, message: 'No file provided' }, { status: 400 });
        }

        const result = await importProductsFromFile(file);
        return NextResponse.json(result, { status: result.success ? 200 : 400 });
    } catch (error) {
        console.error('[API] Bulk Import Error:', error);
        return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }
}
