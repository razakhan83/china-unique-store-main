import { Suspense } from 'react';
import Categories, { CategoriesSkeleton } from '@/features/category/components/Categories';

export const metadata = {
  title: 'Categories',
  description: 'Explore all product categories at China Unique Store. Browse kitchen accessories, home decor, electronics, health & beauty, toys, and more.',
  alternates: { canonical: '/categories' },
};

export default function CategoriesPage() {
  return (
    <Suspense fallback={<CategoriesSkeleton />}>
      <Categories />
    </Suspense>
  );
}
