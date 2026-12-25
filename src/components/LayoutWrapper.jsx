import { Suspense } from 'react';
import Link from 'next/link';

import ConditionalLayoutElements, { HomeOnlyLayoutElements } from '@/components/ConditionalLayoutElements';
import FooterWholesale from '@/components/FooterWholesale';
import FacebookIcon from '@/components/icons/FacebookIcon';
import InstagramIcon from '@/components/icons/InstagramIcon';
import Navbar from '@/components/Navbar';
import StoreDeferredChrome from '@/components/StoreDeferredChrome';
import StoreLogo from '@/components/StoreLogo';
import WhatsAppIcon from '@/components/icons/WhatsAppIcon';
import { normalizeSocialUrl } from '@/features/settings/settings-social';
import { createWhatsAppUrl } from '@/lib/whatsapp';
import WebsiteFeedbackButton from '@/features/feedback/components/WebsiteFeedbackButton';
import ProductPageScrollReset from '@/features/product/components/ProductPageScrollReset';
import { SITE_NAME } from '@/lib/siteSeo';
import { CLAIM_WINDOW_DAYS, DELIVERY_DAYS_MAJOR_CITIES } from '@/features/settings/settings-policy';

// Only promises the store actually keeps. The numbers live in lib/storePolicy.js.
const PROMISES = [
  { title: 'Cash on delivery', sub: 'Pay when your parcel arrives' },
  { title: 'Nationwide delivery', sub: `${DELIVERY_DAYS_MAJOR_CITIES} working days in major cities` },
  { title: 'Damaged or wrong item?', sub: `Report it within ${CLAIM_WINDOW_DAYS} days for a replacement` },
  { title: 'WhatsApp support', sub: 'Real people, order help' },
];

// Shown when no footer links are set in the admin panel.
const DEFAULT_LINKS = [
  { href: '/products', label: 'All products' },
  { href: '/products?category=new-arrivals', label: 'New arrivals' },
  { href: '/products?category=special-offers', label: 'Special offers' },
];

const footerLinkClass = 'inline-flex min-h-11 items-center text-sm underline-offset-4 hover:underline md:min-h-9';
const legalLinkClass = 'inline-flex min-h-11 items-center underline-offset-4 hover:text-white hover:underline md:min-h-6';

export default function LayoutWrapper({ children, categories, settings }) {
  const whatsappLink = createWhatsAppUrl(settings.whatsappNumber);
  const facebookUrl = normalizeSocialUrl(settings.facebookPageUrl);
  const instagramUrl = normalizeSocialUrl(settings.instagramUrl);
  const socialLinks = [
    { href: facebookUrl, label: 'Facebook', icon: FacebookIcon },
    { href: instagramUrl, label: 'Instagram', icon: InstagramIcon },
    { href: whatsappLink, label: 'WhatsApp', icon: WhatsAppIcon },
  ].filter((link) => Boolean(link.href));
  const customLinks = (Array.isArray(settings.customPages) ? settings.customPages : [])
    .filter((page) => page?.isEnabled !== false && page?.showInFooter !== false)
    .map((page) => ({ href: `/${String(page.slug || '').replace(/^\/+/, '')}`, label: page.label || page.title }));
  const footerLinks = [
    ...(customLinks.length > 0 ? customLinks : DEFAULT_LINKS),
    { href: '/contact-us', label: 'Contact support' },
  ];

  // Set on :root, so the shades mixed from it and the panels rendered outside this wrapper follow too.
  const brandColor = /^#[0-9a-f]{6}$/i.test(settings?.primaryColor || '') ? settings.primaryColor : null;

  return (
    <>
      {settings?.faviconUrl ? (
        <>
          <link rel="icon" href={settings.faviconUrl} />
          <link rel="shortcut icon" href={settings.faviconUrl} />
          <link rel="apple-touch-icon" href={settings.faviconUrl} />
        </>
      ) : null}
      {brandColor ? <style>{`:root{--color-primary:${brandColor}}`}</style> : null}
      <div className="flex min-h-screen flex-col bg-background" suppressHydrationWarning>
        <a
          href="#store-main"
          className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:left-4 focus-visible:top-4 focus-visible:z-[600] focus-visible:rounded-lg focus-visible:bg-card focus-visible:px-4 focus-visible:py-3 focus-visible:text-sm focus-visible:font-semibold focus-visible:text-foreground focus-visible:shadow-lg"
        >
          Skip to content
        </a>
        <Suspense>
          <ProductPageScrollReset />
        </Suspense>
        <Navbar
          categories={categories}
          storeName={settings.storeName}
          lightLogoUrl={settings.lightLogoUrl}
          darkLogoUrl={settings.darkLogoUrl}
          logoScalePercent={settings.logoScalePercent}
          announcementBarEnabled={settings.announcementBarEnabled}
          announcementBarText={settings.announcementBarText}
          announcementBarMessages={settings.announcementBarMessages}
          navigationMenuItems={settings.navigationMenuItems}
          facebookPageUrl={settings.facebookPageUrl}
          instagramUrl={settings.instagramUrl}
          whatsappNumber={settings.whatsappNumber}
          tiktokPageUrl={settings.tiktokPageUrl}
        />

        <main id="store-main" tabIndex={-1} className="flex-1 outline-none min-h-[80vh] overflow-x-clip store-fade">{children}</main>

        <ConditionalLayoutElements showWhileLoading>
          {/* Inside, focus outlines and selected text turn white: the usual green would not show. */}
          <footer
            id="store-footer"
            className="bg-primary pt-10 text-primary-foreground selection:bg-white selection:text-primary md:pt-14 [&_a:focus-visible]:outline-white [&_button:focus-visible]:outline-white"
          >
            <div className="store-container">
              <HomeOnlyLayoutElements>
                <FooterWholesale whatsappNumber={settings.whatsappNumber} storeName={settings.storeName} />
              </HomeOnlyLayoutElements>

              <div className="grid gap-8 md:grid-cols-2 md:gap-x-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-x-16">
                <div className="md:max-lg:col-span-2">
                  {/* The uploaded logos are green and black, which cannot be read here. */}
                  <StoreLogo
                    storeName={settings.storeName}
                    lightLogoUrl={settings.lightLogoUrl}
                    darkLogoUrl={settings.darkLogoUrl}
                    white
                    className="w-fit"
                  />
                  <p className="mt-4 max-w-sm text-sm leading-relaxed text-primary-muted">
                    {settings.storeDescription || 'A premium destination for kitchenware, home decor, and lifestyle pieces chosen for everyday elegance.'}
                  </p>
                </div>

                <div>
                  <h2 className="type-title">Contact</h2>
                  <address className="mt-2 text-sm not-italic">
                    {whatsappLink ? (
                      <a href={whatsappLink} className="inline-flex min-h-11 items-center gap-2 font-semibold tabular-nums underline-offset-4 hover:underline md:min-h-9">
                        <WhatsAppIcon className="size-4 shrink-0" aria-hidden="true" />
                        <span className="sr-only">WhatsApp</span>
                        {settings.whatsappNumber}
                      </a>
                    ) : null}
                    <p className="max-w-xs text-primary-muted">
                      {settings.businessAddress || 'Shop No B-41, Gul Tijarah Mall, Karachi, Pakistan'}
                    </p>
                  </address>
                  {socialLinks.length > 0 ? (
                    <div className="mt-2 -ml-3 flex">
                      {socialLinks.map(({ href, label, icon: Icon }) => (
                        <a
                          key={label}
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={label}
                          className="inline-flex size-11 items-center justify-center rounded-full transition-colors hover:bg-primary-deep"
                        >
                          <Icon className="size-5" />
                        </a>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div>
                  <h2 className="type-title">Quick links</h2>
                  <ul className="mt-2 grid grid-cols-2 gap-x-6">
                    {footerLinks.map(({ href, label }) => (
                      <li key={href}>
                        <Link href={href} scroll={true} className={footerLinkClass}>{label}</Link>
                      </li>
                    ))}
                    <li>
                      <WebsiteFeedbackButton className={footerLinkClass} />
                    </li>
                  </ul>
                </div>
              </div>

              <ul className="mt-8 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-white/15 pt-6 text-sm md:mt-10 lg:grid-cols-4">
                {PROMISES.map(({ title, sub }) => (
                  <li key={title}>
                    <p className="font-semibold">{title}</p>
                    <p className="text-primary-muted">{sub}</p>
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex flex-col gap-x-6 gap-y-1 border-t border-white/15 pt-4 text-xs text-primary-muted lg:flex-row lg:items-center lg:pt-6">
                <p>&copy; {new Date().getFullYear()} {settings.storeName || SITE_NAME}. All rights reserved.</p>
                <div className="flex flex-wrap gap-x-5">
                  <Link href="/terms-of-service" scroll={true} className={legalLinkClass}>Terms of service</Link>
                  <Link href="/privacy-policy" scroll={true} className={legalLinkClass}>Privacy policy</Link>
                  <Link href="/contact-us" scroll={true} className={legalLinkClass}>Contact us</Link>
                </div>
                <p className="lg:ml-auto">
                  Developed by{' '}
                  <a
                    href="https://github.com/razakhan83"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-white underline-offset-4 hover:underline"
                  >
                    Ahmed Raza
                  </a>
                </p>
              </div>
            </div>
          </footer>
        </ConditionalLayoutElements>
      </div>
      <ConditionalLayoutElements>
        <StoreDeferredChrome freeShippingThreshold={settings.freeShippingThreshold} whatsappNumber={settings.whatsappNumber} storeName={settings.storeName} />
      </ConditionalLayoutElements>
    </>
  );
}
