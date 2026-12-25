import { SkeletonLines } from '@/components/ui/skeleton';
import ProductDescription from '@/features/product/components/ProductDescription';
import ProductDetailsTabs from '@/features/product/components/ProductDetailsTabs';
import { getProductForPage } from '@/features/product/product-queries';
import { getProductReviewSummaryOrEmpty } from '@/features/product/product-review-summary';
import ProductReviews from '@/features/review/components/ProductReviews';

const DESCRIPTION_FALLBACK = 'No description has been added for this product yet.';

/** Description and reviews. */
export async function ProductTabs({ slug }) {
  const product = await getProductForPage(slug);

  const reviewSummary = await getProductReviewSummaryOrEmpty(product._id);

  return (
    <ProductDetailsTabs
      reviewCount={reviewSummary.reviewCount}
      descriptionContent={<ProductDescription description={product.Description} fallback={DESCRIPTION_FALLBACK} />}
      reviewsContent={<ProductReviews productId={product._id} productName={product.Name} />}
    />
  );
}

export function ProductTabsSkeleton() {
  return (
    <div className="mt-8 md:mt-14 lg:grid lg:grid-cols-2 lg:items-start lg:gap-12">
      {['7rem', '6rem'].map((width, index) => (
        <div key={width} className="border-t border-border pb-6">
          <SkeletonLines className="border border-transparent py-4 text-lg" widths={[width]} />
          <SkeletonLines className="text-base leading-relaxed" widths={index === 0 ? ['95%', '90%', '60%'] : ['60%', '80%']} />
        </div>
      ))}
    </div>
  );
}
