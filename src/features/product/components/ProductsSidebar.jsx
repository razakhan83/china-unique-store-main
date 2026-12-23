import { SkeletonLines } from '@/components/ui/skeleton';
import { getStoreCategories } from '@/features/category/category-queries';
import ProductsSidebarClient from '@/features/product/components/ProductsSidebarClient';

/** Category list beside the products, on larger screens. */
export async function ProductsSidebar({ category }) {
  return <ProductsSidebarClient categories={await getStoreCategories()} activeCategory={category} />;
}

export function ProductsSidebarSkeleton() {
  return (
    <div className="hidden w-[240px] shrink-0 flex-col py-2 pr-4 md:flex lg:w-[260px]">
      <SkeletonLines className="mb-2.5 px-1 text-xs" widths={['5.75rem']} />
      <div className="flex flex-col space-y-0.5">
        {Array.from({ length: 12 }, (_, index) => (
          <SkeletonLines key={index} className="px-3 py-2 text-sm" widths={[`${45 + ((index * 17) % 35)}%`]} />
        ))}
      </div>
    </div>
  );
}
