import dynamic from 'next/dynamic';
import { Suspense } from 'react';
import { cacheLife, cacheTag } from 'next/cache';
import Link from 'next/link';
import WhatsAppIcon from '@/components/icons/WhatsAppIcon';
import { getStoreSettings, getStoreStats } from '@/lib/data';
import { createWhatsAppUrl } from '@/lib/whatsapp';

const WHOLESALE_STEPS = [
  { title: 'Send your list', text: 'Message us the products and quantities you are looking for.' },
  { title: 'Get your quote', text: 'We check stock and reply with wholesale pricing for your order.' },
  { title: 'Confirm and ship', text: 'Once you approve the quote, we pack your order and ship it across Pakistan.' },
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
    `Hello ${storeName}, I am interested in wholesale / bulk pricing. Products and quantities: `,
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

      <section id="store-wholesale-cta" aria-labelledby="wholesale-heading" className="mt-auto border-t border-border bg-primary/5 px-4 py-14 sm:py-20">
        <div className="mx-auto max-w-5xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-primary sm:text-sm">For retailers &amp; resellers</p>
            <h2 id="wholesale-heading" className="mb-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Wholesale &amp; Bulk Orders
            </h2>
            <p className="text-base leading-relaxed text-foreground/80 sm:text-lg">
              Stocking a shop or reselling online? Tell us what you need and we will send you wholesale pricing for your quantities.
            </p>
          </div>

          <ol className="mt-10 grid gap-4 sm:grid-cols-3 sm:gap-5">
            {WHOLESALE_STEPS.map((step, index) => (
              <li key={step.title} className="rounded-2xl border border-border/80 bg-card p-5 text-left sm:p-6">
                <span className="mb-3 flex size-8 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary tabular-nums">
                  {index + 1}
                </span>
                <h3 className="mb-1 text-base font-semibold text-foreground">{step.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{step.text}</p>
              </li>
            ))}
          </ol>

          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            {wholesaleLink ? (
              <a
                href={wholesaleLink}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-[15px] font-semibold text-primary-foreground shadow-none transition-all duration-200 hover:bg-primary/90 active:scale-[0.98] sm:w-auto"
              >
                <WhatsAppIcon className="size-4.5 shrink-0 transition-transform duration-200 group-hover:scale-105" />
                Request wholesale prices
              </a>
            ) : null}
            <Link
              href="/contact-us"
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-border bg-card px-6 py-3 text-[15px] font-semibold text-foreground transition-colors hover:bg-muted/60 sm:w-auto"
            >
              Other ways to reach us
            </Link>
          </div>
        </div>
      </section>

      <div id="store-faq-wrapper">
        <HomeFaqSection whatsappUrl={whatsappLink} />
      </div>
    </>
  );
}
