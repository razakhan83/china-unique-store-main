import { Suspense } from 'react';

import { AddProduct, ProductEditorSkeleton } from '@/features/product/components/admin/ProductEditor';

export default function AddProductPage() {
  return (
    <div className="mx-auto w-full max-w-6xl">
      <Suspense fallback={<ProductEditorSkeleton />}>
        <AddProduct />
      </Suspense>
    </div>
  );
}
