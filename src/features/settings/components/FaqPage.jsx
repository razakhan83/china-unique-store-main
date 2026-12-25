import { cacheLife, cacheTag } from 'next/cache';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import FaqPageClient from '@/features/settings/components/FaqPageClient';
import { settingsTags } from '@/features/settings/settings-cache';
import { getVisibleCustomPage, getStoreSettings } from '@/features/settings/settings-queries';
import { withKeys } from '@/lib/withKeys';

export async function FaqPage() {
  'use cache';
  cacheLife('foreverish');
  cacheTag(settingsTags.all);

  const [page, settings] = await Promise.all([
    getVisibleCustomPage('faq'),
    getStoreSettings(),
  ]);

  return (
    <FaqPageClient
      whatsappNumber={settings.whatsappNumber}
      storeName={settings.storeName}
      pageTitle={page.title}
      pageDescription={page.description}
    />
  );
}

const FILTER_WIDTHS = [98, 176, 176, 160];
// The first two questions wrap on phones.
const QUESTIONS = [
  { phone: ['90%', '45%'], desktop: '22rem' },
  { phone: ['95%', '40%'], desktop: '23rem' },
  { phone: ['80%'], desktop: '17rem' },
  { phone: ['95%'], desktop: '20rem' },
  { phone: ['88%'], desktop: '19rem' },
  { phone: ['90%'], desktop: '19rem' },
  { phone: ['90%'], desktop: '19rem' },
  { phone: ['84%'], desktop: '18rem' },
];

export function FaqPageSkeleton() {
  return (
    <div className="min-h-screen bg-background pt-6 pb-16 md:pt-10 md:pb-24">
      <div className="store-container grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start lg:gap-16">
        <div>
          <SkeletonLines className="text-sm" widths={['5.5rem']} />
          <SkeletonLines className="type-page mt-4 sm:hidden" widths={['85%', '55%']} />
          <SkeletonLines className="type-page mt-4 hidden sm:block lg:hidden" widths={['14em']} />
          <SkeletonLines className="type-page mt-4 hidden lg:block" widths={['80%', '55%']} />
          <SkeletonLines className="mt-3 max-w-md text-base leading-relaxed" widths={['100%', '80%']} />
        </div>

        <div className="min-w-0">
          <Skeleton className="h-12 w-full rounded-lg" />
          <div className="mt-3 flex flex-wrap gap-2">
            {withKeys(FILTER_WIDTHS, (width) => width).map(({ item: width, key }) => (
              <Skeleton key={key} className="h-11 rounded-lg" style={{ width }} />
            ))}
          </div>

          <div className="mt-6 divide-y divide-border border-y border-border">
            {withKeys(QUESTIONS, (question) => question.desktop).map(({ item: question, key }) => (
              <div key={key} className="py-[17px]">
                <SkeletonLines className="text-base sm:hidden" widths={question.phone} />
                <SkeletonLines className="text-base max-sm:hidden" widths={[question.desktop]} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
