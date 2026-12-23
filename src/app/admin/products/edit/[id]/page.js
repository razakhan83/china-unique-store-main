import { Suspense } from 'react';

import { EditProduct, ProductEditorSkeleton } from '@/features/product/components/admin/ProductEditor';

export default function EditProductPage({ params }) {
  return (
    <div className="mx-auto w-full max-w-6xl">
      <Suspense fallback={<ProductEditorSkeleton edit />}>
        {params.then(({ id }) => (
          <EditProduct id={id} />
        ))}
      </Suspense>
    </div>
  );
}
