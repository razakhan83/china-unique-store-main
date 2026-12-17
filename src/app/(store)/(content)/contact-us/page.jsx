import { cacheLife, cacheTag } from 'next/cache';
import Link from 'next/link';
import { ArrowUpRight, ChevronRight, Mail, Phone } from 'lucide-react';

import WhatsAppIcon from '@/components/icons/WhatsAppIcon';
import InstagramIcon from '@/components/icons/InstagramIcon';
import FacebookIcon from '@/components/icons/FacebookIcon';
import { getStoreSettings } from '@/lib/data';
import { pageMetadata } from '@/lib/siteSeo';
import { formatStorePhone, resolveStorePhone, storePhoneTelHref } from '@/lib/storeContact';
import { createWhatsAppUrl } from '@/lib/whatsapp';

export const metadata = pageMetadata({
  canonical: '/contact-us',
  title: 'Contact Us',
  description: 'Contact China Unique customer support on WhatsApp, phone, or email for order assistance and inquiries.',
});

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

export default async function ContactUsPage() {
  'use cache';
  cacheLife('foreverish');
  cacheTag('settings');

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
    <div className="bg-background pb-24 pt-6 sm:pt-10">
      <div className="container mx-auto max-w-5xl px-4 sm:px-6">
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link href="/" className="transition-colors hover:text-primary">Home</Link>
          <ChevronRight className="size-3" aria-hidden />
          <span className="font-medium text-foreground">Contact Us</span>
        </nav>

        <header className="border-b border-border pb-6">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">Contact us</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
            For an existing order, send your order ID on WhatsApp. It is the quickest way for us to find it.
          </p>
        </header>

        <div className="grid gap-10 pt-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-16">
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
        </div>
      </div>
    </div>
  );
}
