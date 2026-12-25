import dynamic from 'next/dynamic';
import { cacheLife, cacheTag } from 'next/cache';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import StoreHighlights from '@/features/home/components/StoreHighlights';
import { HOME_PAGE_LIFE } from '@/features/home/home-cache';
import { getStoreStats } from '@/features/home/home-queries';
import { settingsTags } from '@/features/settings/settings-cache';
import { getStoreSettings } from '@/features/settings/settings-queries';
import { createWhatsAppUrl } from '@/lib/whatsapp';

const HomeFaqSection = dynamic(() => import('@/features/home/components/HomeFaqSection'), {
  loading: () => <HomeFaqSkeleton />,
});

export async function HomeStats() {
  'use cache';
  cacheLife(HOME_PAGE_LIFE);
  cacheTag(settingsTags.all);

  const [settings, stats] = await Promise.all([
    getStoreSettings(),
    getStoreStats(),
  ]);

  return (
    <div id="store-animated-stats">
      <StoreHighlights
        deliveredOrders={stats?.deliveredOrders}
        customers={stats?.customers}
        reviewCount={stats?.reviewCount}
        positiveReviewCount={stats?.positiveReviewCount}
        storeName={settings.storeName || 'China Unique Store'}
      />
    </div>
  );
}

/** The common questions at the end of the home page. */
export default async function HomeBelowFold() {
  'use cache';
  cacheLife(HOME_PAGE_LIFE);
  cacheTag(settingsTags.all);

  const settings = await getStoreSettings();
  const whatsappLink = createWhatsAppUrl(settings.whatsappNumber);

  return (
    <div id="store-faq-wrapper">
      <HomeFaqSection whatsappUrl={whatsappLink} />
    </div>
  );
}

// The width of each question, and of its second line on phones.
const FAQ_LINES = [
  ['19em', '5em'],
  ['20em', '6em'],
  ['18em'],
  ['26em', '12em'],
  ['19em'],
];

export function HomeFaqSkeleton() {
  return (
    <div aria-hidden="true" className="store-section bg-background">
      <div className="store-container grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
        <div>
          <SkeletonLines className="type-section" widths={['13em']} />
          <SkeletonLines className="mt-2 max-w-sm text-sm md:text-base" widths={['95%', '70%']} />
          <div className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-3">
            <Skeleton className="h-11 w-44 rounded-lg" />
            <Skeleton className="h-11 w-36 rounded-lg" />
          </div>
        </div>

        <div className="divide-y divide-border self-start rounded-2xl border border-border bg-card px-4 md:px-6">
          {FAQ_LINES.map(([width, phoneWidth], index) => (
            <div key={index}>
              <div className="border border-transparent py-4 text-base">
                <SkeletonLines widths={[width]} />
                {phoneWidth ? <SkeletonLines className="sm:hidden" widths={[phoneWidth]} /> : null}
              </div>
              {/* The first answer starts open. */}
              {index === 0 ? (
                <div className="max-w-prose pb-5 text-sm leading-relaxed md:text-base md:leading-relaxed">
                  <SkeletonLines widths={['100%', '95%', '60%']} />
                  <SkeletonLines className="sm:hidden" widths={['40%']} />
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Same frame as StoreHighlights. */
export function HomeStatsSkeleton() {
  return (
    <div aria-hidden="true" className="border-y border-border bg-card py-8 md:py-10">
      <div className="store-container flex flex-col gap-6 md:flex-row md:items-center md:justify-between md:gap-12">
        <div className="w-full max-w-xl">
          <SkeletonLines className="type-section" widths={['14em']} />
          {/* Beside the numbers the text wraps once more on tablets. */}
          <SkeletonLines className="type-section hidden md:block lg:hidden" widths={['5em']} />
          <SkeletonLines className="mt-2 text-sm md:text-base" widths={['100%', '80%']} />
          <SkeletonLines className="text-sm sm:max-md:hidden md:text-base lg:hidden" widths={['40%']} />
        </div>
        <div className="flex shrink-0 divide-x divide-border">
          {[0, 1].map((index) => (
            <div key={index} className="px-5 first:pl-0 last:pr-0 md:px-8">
              <SkeletonLines className="type-page w-[2.5em]" />
              <SkeletonLines className="w-[8em] text-xs md:text-sm" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
