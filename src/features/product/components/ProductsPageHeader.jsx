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

export function ProductsPageHeaderSkeleton({ hasSearch = false }) {
  return (
    <>
      <div className="products-page-bar fixed inset-x-0 top-[calc(56px+var(--announcement-height))] z-30 border-b border-border bg-background md:hidden">
        <div className="flex gap-2 overflow-hidden px-4 py-2.5">
          {[81, 130, 91, 158, 153].map((width) => (
            <Skeleton key={width} className="h-(--control-sm) shrink-0 rounded-full" style={{ width }} />
          ))}
        </div>
      </div>
      <div className="h-14 md:hidden" />

      <div className="store-container pt-4 md:pt-6">
        <SkeletonLines className="mb-2 text-sm" widths={['9.25rem']} />
        <SkeletonLines className="type-page" widths={['5.6em']} />
        {hasSearch ? <Skeleton className="mt-3 h-(--control-sm) w-36 rounded-full" /> : null}
      </div>
    </>
  );
}
