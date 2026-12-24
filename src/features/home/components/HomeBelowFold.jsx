import dynamic from 'next/dynamic';
import { cacheLife, cacheTag } from 'next/cache';
import Link from 'next/link';
import WhatsAppIcon from '@/components/icons/WhatsAppIcon';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import { HOME_PAGE_LIFE } from '@/features/home/home-cache';
import { getStoreStats } from '@/features/home/home-queries';
import { settingsTags } from '@/features/settings/settings-cache';
import { getStoreSettings } from '@/features/settings/settings-queries';
import { createWhatsAppUrl } from '@/lib/whatsapp';

// What a buyer needs to tell us before we can price a bulk order.
const WHOLESALE_DETAILS = [
  ['Products', 'Names or links of the items you want'],
  ['Quantity', 'How many of each'],
  ['City', 'Where the order should be delivered'],
];

const AnimatedStats = dynamic(() => import('@/features/home/components/AnimatedStats'), {
  loading: () => <HomeStatsSkeleton />,
});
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
      <AnimatedStats
        deliveredOrders={stats?.deliveredOrders}
        customers={stats?.customers}
        reviewCount={stats?.reviewCount}
        positiveReviewCount={stats?.positiveReviewCount}
        storeName={settings.storeName || 'China Unique Store'}
      />
    </div>
  );
}

/** The wholesale invitation and the common questions at the end of the home page. */
export default async function HomeBelowFold() {
  'use cache';
  cacheLife(HOME_PAGE_LIFE);
  cacheTag(settingsTags.all);

  const settings = await getStoreSettings();
  const whatsappLink = createWhatsAppUrl(settings.whatsappNumber);
  const storeName = settings.storeName || 'China Unique Store';
  const wholesaleLink = createWhatsAppUrl(
    settings.whatsappNumber,
    `Hello ${storeName}, I am interested in wholesale / bulk pricing. \nProducts: \nQuantity: \nCity: `,
  );

  return (
    <>
      <section id="store-wholesale-cta" aria-labelledby="wholesale-heading" className="mt-auto border-t border-border bg-card">
        <div className="mx-auto grid max-w-5xl gap-8 px-4 py-12 sm:px-6 sm:py-16 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-16">
          <div>
            <h2 id="wholesale-heading" className="text-xl font-bold tracking-tight text-foreground md:text-2xl">
              Wholesale &amp; bulk orders
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
              For shops and online resellers. Send us your list on WhatsApp and we will reply with wholesale prices for your quantities.
            </p>
            <div className="mt-6 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:gap-5">
              {wholesaleLink ? (
                <a
                  href={wholesaleLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 active:scale-[0.98]"
                >
                  <WhatsAppIcon className="size-4.5 shrink-0" />
                  Request wholesale prices
                </a>
              ) : null}
              <Link
                href="/contact-us"
                className="inline-flex min-h-11 items-center justify-center text-sm font-semibold text-primary underline-offset-4 hover:underline"
              >
                Other ways to reach us
              </Link>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground">Include in your message</h3>
            <dl className="mt-3 divide-y divide-border border-y border-border">
              {WHOLESALE_DETAILS.map(([term, detail]) => (
                <div key={term} className="flex gap-4 py-3 text-sm">
                  <dt className="w-24 shrink-0 font-semibold text-foreground">{term}</dt>
                  <dd className="text-muted-foreground">{detail}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <div id="store-faq-wrapper">
        <HomeFaqSection whatsappUrl={whatsappLink} />
      </div>
    </>
  );
}

// The question, and the width of its second line on phones.
const FAQ_LINES = [
  ['17em', '5em'],
  ['19em', '6em'],
  ['17em'],
  ['19em', '10em'],
  ['17em'],
];

function HomeFaqSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="border-t border-border/70 bg-background py-12 sm:py-16 lg:py-20"
      style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 350px' }}
    >
      <div className="container mx-auto max-w-4xl px-4 sm:px-6">
        <div className="mx-auto mb-8 max-w-2xl space-y-1.5 sm:mb-10">
          <SkeletonLines className="text-xl md:text-2xl *:justify-center" widths={['14em']} />
          <SkeletonLines className="text-xs sm:text-sm *:justify-center" widths={['24em']} />
        </div>

        <div className="rounded-2xl border border-border bg-card p-2 sm:p-4">
          {FAQ_LINES.map(([width, phoneWidth], index) => (
            <div key={index} className="px-2 py-1 sm:px-4">
              <div className="border border-transparent py-3.5 text-sm leading-snug sm:text-base sm:leading-snug">
                <SkeletonLines widths={[width]} />
                {phoneWidth ? <SkeletonLines className="sm:hidden" widths={[phoneWidth]} /> : null}
              </div>
              {/* The first answer starts open. */}
              {index === 0 ? (
                <div className="pb-4 text-xs leading-relaxed sm:text-sm sm:leading-relaxed">
                  <SkeletonLines widths={['100%', '60%']} />
                  <SkeletonLines className="sm:hidden" widths={['95%', '40%']} />
                </div>
              ) : null}
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-xl border border-border/70 bg-muted/30 px-5 py-3.5 text-xs sm:flex-row sm:text-sm">
          <SkeletonLines className="w-[18em] max-w-full" />
          <SkeletonLines className="w-[20em] max-w-full" />
        </div>
      </div>
    </div>
  );
}

// Text beside other text wraps to one more line on phones and tablets.
const WRAPPED_LINE = 'sm:max-md:hidden lg:hidden';

/** Same frame as AnimatedStats. */
export function HomeStatsSkeleton() {
  return (
    <div aria-hidden="true" className="w-full border-t border-border/40 bg-background py-14 sm:py-16 md:py-24">
      <div className="container mx-auto max-w-7xl px-4">
        <div className="mb-10 sm:mb-14 md:mb-20">
          <SkeletonLines className="text-xl md:hidden *:justify-center" widths={['7em', '11em']} />
          <SkeletonLines className="hidden text-2xl md:block *:justify-center" widths={['18em']} />
          <SkeletonLines className="mx-auto mt-4 max-w-2xl text-xs leading-relaxed sm:hidden *:justify-center" widths={['90%', '90%', '60%']} />
          <SkeletonLines className="mx-auto mt-6 hidden max-w-2xl text-base leading-relaxed sm:block md:text-lg md:leading-relaxed *:justify-center" widths={['90%', '85%']} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-4 md:gap-8">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="flex flex-col items-center rounded-2xl border border-border/80 bg-card p-4 sm:p-7 md:p-8">
              <Skeleton className="mb-2.5 size-6 sm:mb-3 sm:size-7 md:size-8" />
              <div className={`mb-1 w-[4em] max-w-full md:mb-1.5 ${index === 3 ? 'text-lg sm:text-xl md:text-2xl' : 'text-xl sm:text-2xl md:text-3xl'}`}>
                <SkeletonLines />
                {/* The last fact, "Cash on Delivery", takes two lines where the tiles are narrow. */}
                {index === 3 ? <SkeletonLines className="sm:max-md:hidden xl:hidden" /> : null}
              </div>
              <div className="w-[8em] max-w-full text-[0.72rem] leading-tight sm:text-xs sm:leading-tight">
                <SkeletonLines />
                {index < 2 ? <SkeletonLines className={WRAPPED_LINE} /> : null}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function HomeBelowFoldSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="border-t border-border bg-card">
        <div className="mx-auto grid max-w-5xl gap-8 px-4 py-12 sm:px-6 sm:py-16 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-16">
          <div>
            <SkeletonLines className="text-xl md:text-2xl" widths={['11em']} />
            <div className="mt-3 max-w-md text-sm leading-relaxed">
              <SkeletonLines widths={['100%', '95%']} />
              <SkeletonLines className={WRAPPED_LINE} widths={['30%']} />
            </div>
            <div className="mt-6 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:gap-5">
              <Skeleton className="h-11 rounded-lg sm:w-60" />
              <div className="flex h-11 items-center justify-center">
                <SkeletonLines className="w-40 text-sm" />
              </div>
            </div>
          </div>

          <div>
            <SkeletonLines className="text-sm" widths={['11em']} />
            <div className="mt-3 divide-y divide-border border-y border-border">
              {WHOLESALE_DETAILS.map(([term, detail]) => (
                <div key={term} className="flex gap-4 py-3 text-sm">
                  <SkeletonLines className="w-24 shrink-0" widths={['4.5em']} />
                  <div className="min-w-0 flex-1">
                    <SkeletonLines widths={['17em']} />
                    {detail.length > 20 ? <SkeletonLines className={WRAPPED_LINE} widths={['5em']} /> : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <HomeFaqSkeleton />
    </div>
  );
}
