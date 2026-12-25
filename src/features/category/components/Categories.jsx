import { cacheLife, cacheTag } from 'next/cache';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import { categoryTags } from '@/features/category/category-cache';
import { getCategoriesPageItems } from '@/features/category/category-queries';
import CategoriesClientPage from '@/features/category/components/CategoriesClientPage';

export default async function Categories() {
  'use cache';
  cacheLife('foreverish');
  cacheTag(categoryTags.all);

  const categories = await getCategoriesPageItems();

  return <CategoriesClientPage initialCategories={categories} />;
}

export function CategoriesSkeleton() {
  return (
    <div className="store-container min-h-screen pb-16 pt-4 md:pt-6">
      <SkeletonLines className="mb-2 text-sm" widths={['9rem']} />
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <SkeletonLines className="type-page flex-1" widths={['8.4em']} />
        <Skeleton className="h-(--control-group) w-full rounded-lg md:max-w-sm" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4">
        {Array.from({ length: 12 }, (_, index) => (
          <div key={index} className="overflow-hidden rounded-xl bg-tint">
            <div className="aspect-4/3" />
            <SkeletonLines className="px-3 pb-3 text-sm leading-snug md:px-4 md:pb-4 md:text-base md:leading-snug" widths={['70%']} />
          </div>
        ))}
      </div>
    </div>
  );
}
