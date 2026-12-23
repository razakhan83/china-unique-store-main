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
    <div className="min-h-screen bg-background pb-16">
      <div className="mx-auto max-w-7xl px-4 pt-4 md:pt-8">
        <Skeleton className="mb-4 h-9 w-[94px] rounded-full md:mb-6" />

        <div className="mb-8 flex flex-col items-center gap-6 md:flex-row md:justify-between md:gap-0">
          <SkeletonLines className="text-2xl md:text-3xl" widths={['8.4em']} />
          <Skeleton className="h-12 w-full max-w-md rounded-full" />
        </div>

        <div className="my-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:gap-8 lg:grid-cols-4 lg:gap-10">
          {Array.from({ length: 12 }, (_, index) => (
            <div key={index} className="flex flex-col items-center pt-4 md:pt-5">
              <Skeleton className="aspect-square w-[75%] rounded-[1rem] md:w-[85%] md:rounded-[1.2rem]" />
              <SkeletonLines className="mb-1 mt-2.5 text-[13px] leading-[1.15] lg:text-sm lg:leading-[1.15]" widths={['7rem']} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
