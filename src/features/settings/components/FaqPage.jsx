import { cacheLife, cacheTag } from 'next/cache';
import { notFound } from 'next/navigation';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import FaqPageClient from '@/features/settings/components/FaqPageClient';
import { settingsTags } from '@/features/settings/settings-cache';
import { getStoreCustomPageBySlug, getStoreSettings } from '@/features/settings/settings-queries';
import { withKeys } from '@/lib/withKeys';

export async function FaqPage() {
  'use cache';
  cacheLife('foreverish');
  cacheTag(settingsTags.customPages, settingsTags.all);

  const [page, settings] = await Promise.all([
    getStoreCustomPageBySlug('faq'),
    getStoreSettings(),
  ]);

  if (!page || page.isEnabled === false) {
    notFound();
  }

  return (
    <FaqPageClient
      whatsappNumber={settings.whatsappNumber}
      storeName={settings.storeName}
      pageTitle={page.title}
      pageDescription={page.description}
    />
  );
}

const TAB_WIDTHS = [98, 180, 180, 174];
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
    <div className="min-h-screen bg-background pb-20 pt-4 sm:pt-8">
      <div className="container mx-auto max-w-4xl px-4 sm:px-6">
        <SkeletonLines className="mb-6 text-xs" widths={['5.25rem']} />

        <div className="mb-8 flex flex-col-reverse items-center justify-between gap-6 border-b border-border/60 pb-8 sm:flex-row sm:gap-8">
          <div className="w-full space-y-2 max-sm:flex max-sm:flex-col max-sm:items-center sm:max-w-lg">
            <SkeletonLines className="text-2xl md:text-3xl" widths={['min(20rem, 80vw)']} />
            <div className="w-full">
              <SkeletonLines className="text-xs leading-relaxed *:justify-center sm:hidden" widths={['93%', '55%']} />
              <SkeletonLines className="text-sm leading-relaxed max-sm:hidden" widths={['90%']} />
            </div>
          </div>
          <Skeleton className="aspect-4/3 w-28 shrink-0 sm:w-36 md:w-44" />
        </div>

        <div className="mb-8 space-y-4">
          <Skeleton className="h-[42px] w-full rounded-xl sm:h-[46px]" />
          <div className="flex gap-2 overflow-hidden pb-1">
            {withKeys(TAB_WIDTHS, (width) => width).map(({ item: width, key }) => (
              <Skeleton key={key} className="h-10 shrink-0 rounded-xl" style={{ width }} />
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-2 sm:p-4">
          {withKeys(QUESTIONS, (question) => question.desktop).map(({ item: question, key }) => (
            <div key={key} className="px-2 py-1 sm:px-4">
              <div className="border border-transparent py-3.5 sm:py-4">
                <SkeletonLines className="text-sm leading-snug sm:hidden" widths={question.phone} />
                <SkeletonLines className="text-base leading-snug max-sm:hidden" widths={[question.desktop]} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
