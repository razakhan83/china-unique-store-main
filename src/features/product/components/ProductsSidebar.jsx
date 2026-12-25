import { SkeletonLines } from '@/components/ui/skeleton';
import { getStoreCategories } from '@/features/category/category-queries';
import ProductsSidebarClient from '@/features/product/components/ProductsSidebarClient';

/** Category list beside the products, on larger screens. */
export async function ProductsSidebar({ category }) {
  return <ProductsSidebarClient categories={await getStoreCategories()} activeCategory={category} />;
}

export function ProductsSidebarSkeleton() {
  return (
    <div className="-ml-3 hidden w-60 shrink-0 flex-col gap-2 md:flex">
      <SkeletonLines className="px-3 text-sm" widths={['5.25rem']} />
      <div className="flex flex-col gap-0.5">
        {Array.from({ length: 12 }, (_, index) => (
          <SkeletonLines key={index} className="px-3 py-2 text-sm" widths={[`${45 + ((index * 17) % 35)}%`]} />
        ))}
      </div>
    </div>
  );
}
