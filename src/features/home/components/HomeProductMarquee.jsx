import dynamic from 'next/dynamic';
import { cacheLife, cacheTag } from 'next/cache';
import { HOME_PAGE_LIFE } from '@/features/home/home-cache';
import { productTags } from '@/features/product/product-cache';

const TiltedProductMarquee = dynamic(() => import('@/features/product/components/TiltedProductMarquee'), {
  loading: () => <HomeProductMarqueeSkeleton />,
});

export default async function HomeProductMarquee() {
  'use cache';
  cacheLife(HOME_PAGE_LIFE);
  cacheTag(productTags.all, productTags.lists);

  return <TiltedProductMarquee />;
}

export function HomeProductMarqueeSkeleton() {
  return <div className="h-[700px] w-full bg-background" />;
}
