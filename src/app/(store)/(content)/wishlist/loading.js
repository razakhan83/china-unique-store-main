import ProductCardSkeleton from '@/components/ProductCardSkeleton';
import { SkeletonLines } from '@/components/ui/skeleton';

export default function WishlistLoading() {
  return (
    <main className="min-h-screen bg-background pb-16 pt-8">
      <div className="container mx-auto max-w-7xl px-4">
        <div className="mb-8">
          <SkeletonLines className="text-2xl md:text-3xl" widths={['5.2em']} />
          <SkeletonLines className="mt-2 md:hidden" widths={['95%', '30%']} />
          <SkeletonLines className="mt-2 hidden md:block" widths={['25.5rem']} />
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </div>
      </div>
    </main>
  );
}
