import { Suspense } from 'react';

import { FeaturedProducts, FeaturedProductsSkeleton } from '@/features/product/components/admin/FeaturedProducts';

export const metadata = {
  title: 'Featured Products | Admin',
};

export default function FeaturedProductsPage() {
  return (
    <Suspense fallback={<FeaturedProductsSkeleton />}>
      <FeaturedProducts />
    </Suspense>
  );
}
