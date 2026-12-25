import { cacheLife, cacheTag } from 'next/cache';
import Link from 'next/link';
import { ArrowUpRight, ChevronRight, Mail, Phone } from 'lucide-react';

import WhatsAppIcon from '@/components/icons/WhatsAppIcon';
import InstagramIcon from '@/components/icons/InstagramIcon';
import FacebookIcon from '@/components/icons/FacebookIcon';
import { buttonVariants } from '@/components/ui/button-variants';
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
          className={buttonVariants({ size: 'lg', className: 'w-full sm:w-auto' })}
        >
          <WhatsAppIcon data-icon="inline-start" />
          Message us on WhatsApp
        </a>

        <ul className="mt-6 border-t border-border">
          {channels.map(({ Icon, label, value, href, external }) => (
            <li key={label} className="border-b border-border">
              <a
                href={href}
                {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="group flex min-h-14 items-center gap-3 py-3 sm:gap-4"
              >
                <Icon className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden />
                <span className="w-18 shrink-0 text-sm text-muted-foreground sm:w-28">{label}</span>
                <span className="min-w-0 flex-1 text-sm font-semibold wrap-anywhere text-foreground group-hover:text-primary">{value}</span>
                {external ? <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-[translate] group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden /> : null}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <aside className="flex flex-col gap-8">
        <div>
          <h2 className="type-title">Visit the shop</h2>
          <address className="mt-2 text-sm not-italic leading-relaxed text-muted-foreground">{address}</address>
          <p className="mt-2 text-sm text-muted-foreground">Monday to Saturday, 10:00 AM to 9:00 PM</p>
          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            Open in Google Maps
            <ArrowUpRight className="size-3.5" aria-hidden />
          </a>
        </div>

        <div>
          <h2 className="type-title">Before you message</h2>
          <ul className="mt-2 divide-y divide-border border-y border-border">
            {HELP_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="group flex min-h-11 items-center justify-between text-sm text-foreground hover:text-primary">
                  {link.label}
                  <ChevronRight className="size-4 text-muted-foreground transition-[translate] group-hover:translate-x-0.5" aria-hidden />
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
        <Skeleton className="h-12 w-full rounded-lg sm:w-60" />
        <div className="mt-6 border-t border-border">
          {['5.5rem', '10.75rem', '8.25rem', '8rem'].map((width) => (
            <div key={width} className="border-b border-border">
              <div className="flex min-h-14 items-center gap-3 py-3 sm:gap-4">
                <Skeleton className="size-5 shrink-0" />
                <SkeletonLines className="w-18 shrink-0 text-sm sm:w-28" widths={['3.5rem']} />
                <SkeletonLines className="min-w-0 flex-1 text-sm" widths={[width]} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-8">
        <div>
          <SkeletonLines className="type-title" widths={['7.5rem']} />
          <SkeletonLines className="mt-2 text-sm leading-relaxed" widths={['19.5rem']} />
          <SkeletonLines className="mt-2 text-sm" widths={['17.25rem']} />
          <div className="flex min-h-11 items-center">
            <SkeletonLines className="text-sm" widths={['10rem']} />
          </div>
        </div>
        <div>
          <SkeletonLines className="type-title" widths={['11.25rem']} />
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
