import { Suspense } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { AdminTopProducts, AdminTopProductsSkeleton } from '@/features/product/components/admin/AdminTopProducts';
import { parseTopProductsSearchParams } from '@/features/product/product-search-params';

export const metadata = {
  title: 'Top Performing Products | Admin',
};

export default function TopPerformingProductsPage({ searchParams }) {
  return (
    <div className="admin-page-stack w-full">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-[12px] text-muted-foreground mb-1">
            <Link href="/admin" className="hover:text-foreground transition-colors">Dashboard</Link>
            <span>/</span>
            <Link href="/admin/products" className="hover:text-foreground transition-colors">Products</Link>
            <span>/</span>
          </div>
          <h1 className="text-2xl font-bold tracking-[-0.04em] text-foreground md:text-[1.75rem]">
            Top Performing Products
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-8 text-[12px]" nativeButton={false} render={<Link href="/admin" />}>
            <ArrowLeft className="mr-1.5 size-3.5" />
            Back to Dashboard
          </Button>
        </div>
      </div>

      <Suspense fallback={<AdminTopProductsSkeleton />}>
        {searchParams.then((params) => (
          <AdminTopProducts {...parseTopProductsSearchParams(params)} />
        ))}
      </Suspense>
    </div>
  );
}
