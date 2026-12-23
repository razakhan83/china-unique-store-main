import { cacheLife, cacheTag } from 'next/cache';
import Link from 'next/link';
import { ArrowUpRight, ChevronRight, Mail, Phone } from 'lucide-react';

import WhatsAppIcon from '@/components/icons/WhatsAppIcon';
import InstagramIcon from '@/components/icons/InstagramIcon';
import FacebookIcon from '@/components/icons/FacebookIcon';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import { settingsTags } from '@/features/settings/settings-cache';
import { getStoreSettings } from '@/features/settings/settings-queries';
import { formatStorePhone, resolveStorePhone, storePhoneTelHref } from '@/features/settings/settings-contact';
import { createWhatsAppUrl } from '@/lib/whatsapp';

const HELP_LINKS = [
  { href: '/orders', label: 'Track an order' },
  { href: '/refund-policy', label: 'Returns and refunds' },
  { href: '/shipping-policy', label: 'Delivery times and charges' },
  { href: '/faq', label: 'Common questions' },
];

function instagramHandle(url) {
  const handle = url.split('instagram.com/')[1]?.replace(/[/?].*$/, '');
  return handle ? `@${handle}` : 'Instagram';
}

/** Both columns of the contact page. The page owns the grid around them. */
export async function ContactDetails() {
  'use cache';
  cacheLife('foreverish');
  cacheTag(settingsTags.all);

  const settings = await getStoreSettings();

  const storeName = settings.storeName || 'China Unique Store';
  const phone = resolveStorePhone(settings.whatsappNumber);
  const whatsappUrl = createWhatsAppUrl(phone, `Hello ${storeName}, I need help with an order or product.`);
  const supportEmail = settings.supportEmail || 'support@chinaunique.pk';
  const address = settings.businessAddress || 'Shop No B-41, Gul Tijarah Mall, Karachi, Pakistan';
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

  // Only channels the store has actually set up are listed.
  const channels = [
    { Icon: Phone, label: 'Phone', value: formatStorePhone(phone), href: storePhoneTelHref(phone) },
    { Icon: Mail, label: 'Email', value: supportEmail, href: `mailto:${supportEmail}` },
    settings.instagramUrl && { Icon: InstagramIcon, label: 'Instagram', value: instagramHandle(settings.instagramUrl), href: settings.instagramUrl, external: true },
    settings.facebookPageUrl && { Icon: FacebookIcon, label: 'Facebook', value: storeName, href: settings.facebookPageUrl, external: true },
  ].filter(Boolean);

  return (
    <>
      <section aria-labelledby="reach-us">
        <h2 id="reach-us" className="sr-only">Ways to reach us</h2>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 active:scale-[0.98] sm:w-auto"
        >
          <WhatsAppIcon className="size-4.5" />
          Message us on WhatsApp
        </a>

        <ul className="mt-6 border-t border-border">
          {channels.map(({ Icon, label, value, href, external }) => (
            <li key={label} className="border-b border-border">
              <a
                href={href}
                {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="group flex min-h-14 items-center gap-4 py-3"
              >
                <Icon className="size-[18px] shrink-0 text-foreground/70" strokeWidth={1.5} aria-hidden />
                <span className="w-20 shrink-0 text-sm text-muted-foreground sm:w-28">{label}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground group-hover:text-primary">{value}</span>
                <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <aside className="space-y-8">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Visit the shop</h2>
          <address className="mt-2 text-sm not-italic leading-relaxed text-muted-foreground">{address}</address>
          <p className="mt-2 text-sm text-muted-foreground">Monday to Saturday, 10:00 AM to 9:00 PM</p>
          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex min-h-8 items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            Open in Google Maps
            <ArrowUpRight className="size-3.5" aria-hidden />
          </a>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-foreground">Before you message</h2>
          <ul className="mt-2 divide-y divide-border border-y border-border">
            {HELP_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="group flex min-h-11 items-center justify-between text-sm text-foreground hover:text-primary">
                  {link.label}
                  <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </>
  );
}

export function ContactDetailsSkeleton() {
  return (
    <>
      <div>
        <Skeleton className="h-12 w-full rounded-lg sm:w-[249px]" />
        <div className="mt-6 border-t border-border">
          {['5.5rem', '10.75rem', '8.25rem', '8rem'].map((width) => (
            <div key={width} className="border-b border-border">
              <div className="flex min-h-14 items-center gap-4 py-3">
                <Skeleton className="size-[18px] shrink-0" />
                <SkeletonLines className="w-20 shrink-0 text-sm sm:w-28" widths={['3.5rem']} />
                <SkeletonLines className="min-w-0 flex-1 text-sm" widths={[width]} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-8">
        <div>
          <SkeletonLines className="text-sm" widths={['5.75rem']} />
          <SkeletonLines className="mt-2 text-sm leading-relaxed" widths={['19.5rem']} />
          <SkeletonLines className="mt-2 text-sm" widths={['17.25rem']} />
          <div className="mt-3 flex min-h-8 items-center">
            <SkeletonLines className="text-sm" widths={['10rem']} />
          </div>
        </div>
        <div>
          <SkeletonLines className="text-sm" widths={['8.75rem']} />
          <div className="mt-2 divide-y divide-border border-y border-border">
            {['6rem', '8.5rem', '11rem', '8rem'].map((width) => (
              <div key={width}>
                <div className="flex min-h-11 items-center">
                  <SkeletonLines className="w-full text-sm" widths={[width]} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
