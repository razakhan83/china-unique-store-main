import { SkeletonLines } from '@/components/ui/skeleton';
import ProductDescription from '@/features/product/components/ProductDescription';
import ProductDetailsTabs from '@/features/product/components/ProductDetailsTabs';
import { getProductForPage } from '@/features/product/product-queries';
import { getProductReviewSummaryOrEmpty } from '@/features/product/product-review-summary';
import ProductReviews from '@/features/review/components/ProductReviews';

const DESCRIPTION_FALLBACK =
  'Discover the perfect addition to your collection. This premium item from China Unique Store is crafted with quality and elegance in mind.';

/** Description and reviews. */
export async function ProductTabs({ slug }) {
  const product = await getProductForPage(slug);
  if (!product) return null;

  const reviewSummary = await getProductReviewSummaryOrEmpty(product._id);

  return (
    <div id="product-reviews" className="scroll-mt-24 md:scroll-mt-32">
      <ProductDetailsTabs
        reviewCount={reviewSummary.reviewCount}
        detailsContent={null}
        descriptionContent={<ProductDescription description={product.Description} fallback={DESCRIPTION_FALLBACK} />}
        reviewsContent={<ProductReviews productId={product._id} productName={product.Name} />}
      />
    </div>
  );
}

export function ProductTabsSkeleton() {
  return (
    <div className="mx-auto mt-6 w-full max-w-4xl px-4 md:mt-16 md:px-0">
      <div className="border-t border-border/60">
        {['6rem', '5.5rem'].map((width) => (
          <SkeletonLines key={width} className="border-b border-border/60 py-3 text-base md:py-5 md:text-lg" widths={[width]} />
        ))}
      </div>
    </div>
  );
}
