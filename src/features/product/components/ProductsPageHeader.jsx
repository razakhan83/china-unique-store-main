import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import { getStoreCategories } from '@/features/category/category-queries';
import ProductsPageHeaderClient from '@/features/product/components/ProductsPageHeaderClient';

/** Category pills, breadcrumb and title above a product list. */
export async function ProductsPageHeader({ category, search, sort, price }) {
  return (
    <ProductsPageHeaderClient
      categories={await getStoreCategories()}
      activeCategory={category}
      searchTerm={search}
      sort={sort}
      price={price}
    />
  );
}

export function ProductsPageHeaderSkeleton() {
  return (
    <>
      <div className="products-page-bar fixed inset-x-0 top-[56px] z-30 border-b border-border/50 bg-background/95 md:hidden">
        <div className="flex gap-1.5 overflow-hidden px-4 py-3 sm:px-6">
          {[75, 121, 87, 146, 150].map((width) => (
            <Skeleton key={width} className="h-8 shrink-0 rounded-full" style={{ width }} />
          ))}
        </div>
      </div>
      <div className="h-[70px] md:hidden" />

      <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-6 md:px-8 lg:px-10 xl:px-14 mb-2 pt-3 md:pt-1">
        <SkeletonLines className="mb-2 text-sm" widths={['9.25rem']} />
        <SkeletonLines className="text-2xl md:text-3xl" widths={['5.6em']} />
      </div>
    </>
  );
}
