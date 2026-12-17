import dynamic from 'next/dynamic';
import { Suspense } from 'react';
import { cacheLife, cacheTag } from 'next/cache';
import Link from 'next/link';
import WhatsAppIcon from '@/components/icons/WhatsAppIcon';
import { getStoreSettings, getStoreStats } from '@/lib/data';
import { createWhatsAppUrl } from '@/lib/whatsapp';

// What a buyer needs to tell us before we can price a bulk order.
const WHOLESALE_DETAILS = [
  ['Products', 'Names or links of the items you want'],
  ['Quantity', 'How many of each'],
  ['City', 'Where the order should be delivered'],
];

const AnimatedStats = dynamic(() => import('@/components/AnimatedStats'), {
  loading: () => null,
});
const TiltedProductMarquee = dynamic(() => import('@/components/TiltedProductMarquee'), {
  loading: () => <div className="h-[700px] w-full bg-background" />,
});
const HomeFaqSection = dynamic(() => import('@/components/HomeFaqSection'), {
  loading: () => null,
});

export default async function HomeBelowFold() {
  'use cache';
  cacheLife('hours');
  cacheTag('settings', 'orders');

  const [settings, stats] = await Promise.all([
    getStoreSettings(),
    getStoreStats(),
  ]);
  const whatsappLink = createWhatsAppUrl(settings.whatsappNumber);
  const storeName = settings.storeName || 'China Unique Store';
  const wholesaleLink = createWhatsAppUrl(
    settings.whatsappNumber,
    `Hello ${storeName}, I am interested in wholesale / bulk pricing. \nProducts: \nQuantity: \nCity: `,
  );

  return (
    <>
      <div id="store-animated-stats">
        <AnimatedStats
          deliveredOrders={stats?.deliveredOrders}
          customers={stats?.customers}
          reviewCount={stats?.reviewCount}
          positiveReviewCount={stats?.positiveReviewCount}
          storeName={storeName}
        />
      </div>

      <div id="store-marquee-wrapper" data-store-reveal>
        <Suspense fallback={<div className="h-[700px] w-full bg-background" />}>
          <div className="store-fade">
            <TiltedProductMarquee />
          </div>
        </Suspense>
      </div>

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
