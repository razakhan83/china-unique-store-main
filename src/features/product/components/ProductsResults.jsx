import ProductsInfiniteGrid from '@/features/product/components/ProductsInfiniteGrid';
import { ProductsPendingResults } from '@/features/product/components/ProductsNavigationFeedback';
import { getProductsList } from '@/features/product/product-queries';

const PRODUCTS_PAGE_SIZE = 20;

/** The first page of products for these filters. More load while scrolling. Placeholder: ProductsGridSkeleton. */
export async function ProductsResults({ category, search, sort, price, inStockOnly = false, layout }) {
  const data = await getProductsList({
    category,
    search,
    sort,
    price,
    inStockOnly,
    page: 1,
    limit: PRODUCTS_PAGE_SIZE,
  });

  return (
    <ProductsPendingResults>
      <ProductsInfiniteGrid
        initialProducts={data.items || []}
        total={data.total || 0}
        initialHasMore={Boolean(data.hasMore)}
        layout={layout}
        category={category}
        search={search}
        sort={sort}
        price={price}
        inStockOnly={inStockOnly}
      />
    </ProductsPendingResults>
  );
}
