import { Suspense } from 'react';
import Link from 'next/link';
import { BadgeCheck, ChevronRight, MapPin, RefreshCcw, ShieldCheck, Truck } from 'lucide-react';

import ConditionalLayoutElements, { HomeOnlyLayoutElements } from '@/components/ConditionalLayoutElements';
import FacebookIcon from '@/components/icons/FacebookIcon';
import InstagramIcon from '@/components/icons/InstagramIcon';
import Navbar from '@/components/Navbar';
import StoreDeferredChrome from '@/components/StoreDeferredChrome';
import StoreLogo from '@/components/StoreLogo';
import WhatsAppIcon from '@/components/icons/WhatsAppIcon';
import { normalizeSocialUrl } from '@/features/settings/settings-social';
import { createWhatsAppUrl } from '@/lib/whatsapp';
import WebsiteFeedbackButton from '@/features/feedback/components/WebsiteFeedbackButton';
import NewsletterForm from '@/features/newsletter/components/NewsletterForm';
import ProductPageScrollReset from '@/features/product/components/ProductPageScrollReset';
import { SITE_NAME } from '@/lib/siteSeo';
import { DELIVERY_DAYS_MAJOR_CITIES, RETURN_WINDOW_DAYS } from '@/features/settings/settings-policy';

// Only promises the store actually keeps. The numbers live in lib/storePolicy.js.
const TRUST_BADGES = [
  { icon: BadgeCheck, title: 'Cash on Delivery', sub: 'Pay when your parcel arrives' },
  { icon: Truck, title: 'Nationwide Delivery', sub: `${DELIVERY_DAYS_MAJOR_CITIES} working days in major cities` },
  { icon: RefreshCcw, title: `${RETURN_WINDOW_DAYS}-Day Replacement`, sub: 'For damaged or incorrect items' },
  { icon: ShieldCheck, title: 'WhatsApp Support', sub: 'Real people, order help' },
];

export default function LayoutWrapper({ children, categories, settings }) {
  const whatsappLink = createWhatsAppUrl(settings.whatsappNumber);
  const facebookUrl = normalizeSocialUrl(settings.facebookPageUrl);
  const instagramUrl = normalizeSocialUrl(settings.instagramUrl);
  const socialLinks = [
    { href: facebookUrl, label: 'Facebook', icon: FacebookIcon },
    { href: instagramUrl, label: 'Instagram', icon: InstagramIcon },
    { href: whatsappLink, label: 'WhatsApp', icon: WhatsAppIcon },
  ].filter((link) => Boolean(link.href));
  const quickLinks = Array.isArray(settings.customPages)
    ? settings.customPages.filter((page) => page?.isEnabled !== false && page?.showInFooter !== false)
    : [];
  const hasAnnouncementBar = settings.announcementBarEnabled && 
    (settings.announcementBarText || (Array.isArray(settings.announcementBarMessages) && settings.announcementBarMessages.length > 0));

  const brandStyles = {
    ...(settings?.primaryColor ? {
      '--color-primary': settings.primaryColor,
      '--color-ring': settings.primaryColor,
      '--color-sidebar-primary': settings.primaryColor,
    } : {}),
    ...(settings?.accentColor ? {
      '--color-accent': settings.accentColor,
    } : {}),
  };

  return (
    <>
      {settings?.faviconUrl ? (
        <>
          <link rel="icon" href={settings.faviconUrl} />
          <link rel="shortcut icon" href={settings.faviconUrl} />
          <link rel="apple-touch-icon" href={settings.faviconUrl} />
        </>
      ) : null}
      <div className="flex min-h-screen flex-col bg-background" style={brandStyles} suppressHydrationWarning>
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

        <main id="store-main" className="flex-1 min-h-[80vh] overflow-x-clip store-fade">{children}</main>

        <ConditionalLayoutElements showWhileLoading>
          <footer id="store-footer" className="border-t border-border/60 bg-muted/70 pt-12 text-foreground">
            <div className="container mx-auto max-w-7xl px-4">

              {/* ── Newsletter Subscription Banner (Only on Home Page) ── */}
              <HomeOnlyLayoutElements>
                <NewsletterForm />
              </HomeOnlyLayoutElements>

              {/* ── Trust Badge Strip ── */}
              <div className="mb-10 grid grid-cols-2 gap-5 border-b border-border/60 pb-10 md:grid-cols-4 md:gap-6">
                {TRUST_BADGES.map(({ icon: Icon, title, sub }) => (
                  <div key={title} className="flex items-start gap-3">
                    <div className="flex shrink-0 items-center justify-center text-primary pt-0.5">
                      <Icon className="size-7" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-foreground">{title}</p>
                      <p className="text-xs text-muted-foreground">{sub}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* ── Main Footer Columns ── */}
              <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
                <div>
                  <div className="mb-5 w-fit origin-left scale-110 sm:scale-125">
                    <StoreLogo
                      storeName={settings.storeName}
                      lightLogoUrl={settings.lightLogoUrl}
                      darkLogoUrl={settings.darkLogoUrl}
                      logoScalePercent={settings.logoScalePercent}
                      variant="light-surface"
                      compact
                    />
                  </div>
                  <p className="max-w-sm leading-relaxed text-muted-foreground">
                    {settings.storeDescription || 'A premium destination for kitchenware, home decor, and lifestyle pieces chosen for everyday elegance.'}
                  </p>
                  {socialLinks.length > 0 && (
                    <div className="mt-5 flex gap-3">
                      {socialLinks.map(({ href, label, icon: Icon }) => (
                        <a
                          key={label}
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={label}
                          className="inline-flex size-11 items-center justify-center rounded-lg border border-border/60 bg-background/80 text-muted-foreground transition-[transform,border-color,background-color,color,opacity] duration-300 hover:-translate-y-1 hover:border-primary/18 hover:bg-background hover:text-foreground"
                        >
                          <Icon className={label === 'WhatsApp' ? 'size-5' : 'size-4'} />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <h3 className="mb-4 text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">Quick Links</h3>
                  <ul className="flex flex-col gap-3 text-muted-foreground">

                    {quickLinks.length > 0 ? (
                      quickLinks.map((item) => {
                        const cleanSlug = String(item.slug || '').replace(/^\/+/, '');
                        return (
                          <li key={item.slug}>
                            <Link href={`/${cleanSlug}`} scroll={true} className="inline-flex items-center gap-2 transition-colors hover:text-foreground">
                              <ChevronRight className="size-4" />
                              {item.label || item.title}
                            </Link>
                          </li>
                        );
                      })
                    ) : (
                      <>
                        <li>
                          <Link href="/products" scroll={true} className="inline-flex items-center gap-2 transition-colors hover:text-foreground">
                            <ChevronRight className="size-4" />
                            All Products
                          </Link>
                        </li>
                        <li>
                          <Link href="/products?category=new-arrivals" scroll={true} className="inline-flex items-center gap-2 transition-colors hover:text-foreground">
                            <ChevronRight className="size-4" />
                            New Arrivals
                          </Link>
                        </li>
                        <li>
                          <Link href="/products?category=special-offers" scroll={true} className="inline-flex items-center gap-2 transition-colors hover:text-foreground">
                            <ChevronRight className="size-4" />
                            Special Offers
                          </Link>
                        </li>
                      </>
                    )}
                    <li>
                      <Link href="/contact-us" scroll={true} className="inline-flex items-center gap-2 transition-colors hover:text-foreground">
                        <ChevronRight className="size-4" />
                        Contact Support
                      </Link>
                    </li>
                    <li>
                      <WebsiteFeedbackButton />
                    </li>
                  </ul>
                </div>
                <div>
                  <h3 className="mb-4 text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">Contact</h3>
                  <ul className="flex flex-col gap-4 text-muted-foreground">
                    <li className="flex items-start gap-3">
                      <WhatsAppIcon className="mt-1 size-4 shrink-0" />
                      <div>
                        <span className="block font-semibold text-foreground">WhatsApp</span>
                        <a href={whatsappLink || '#'} className="transition-colors hover:text-foreground">
                          {settings.whatsappNumber}
                        </a>
                      </div>
                    </li>
                    <li className="flex items-start gap-3">
                      <MapPin className="mt-0.5 size-4" />
                      <div>
                        <span className="block font-semibold text-foreground">Location</span>
                        <span>{settings.businessAddress || 'Shop No B-41, Gul Tijarah Mall, Karachi, Pakistan'}</span>
                      </div>
                    </li>
                    <li className="flex items-start gap-3">
                      <Truck className="mt-0.5 size-4" />
                      <div>
                        <span className="block font-semibold text-foreground">Delivery</span>
                        <span>Nationwide shipping and order support via WhatsApp</span>
                      </div>
                    </li>
                    <li className="pt-1">
                      <Link
                        href="/contact-us"
                        scroll={true}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
                      >
                        View all contact channels →
                      </Link>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-border/80 pt-6 text-xs text-muted-foreground sm:flex-row">
                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-center sm:text-left">
                  <p>&copy; {new Date().getFullYear()} {settings.storeName || SITE_NAME}. All rights reserved.</p>
                  <span className="hidden sm:inline text-border">·</span>
                  <div className="flex items-center gap-3">
                    <Link href="/terms-of-service" scroll={true} className="transition-colors hover:text-foreground">
                      Terms of Service
                    </Link>
                    <span className="size-1 rounded-full bg-border" />
                    <Link href="/privacy-policy" scroll={true} className="transition-colors hover:text-foreground">
                      Privacy Policy
                    </Link>
                    <span className="size-1 rounded-full bg-border" />
                    <Link href="/contact-us" scroll={true} className="transition-colors hover:text-foreground">
                      Contact Us
                    </Link>
                  </div>
                </div>
                <p className="text-center text-xs text-muted-foreground">
                  Developed by{' '}
                  <a
                    href="https://github.com/razakhan83"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-foreground hover:text-primary transition-colors underline-offset-4 hover:underline"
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
        <StoreDeferredChrome freeShippingThreshold={settings.freeShippingThreshold} whatsappNumber={settings.whatsappNumber} storeName={settings.storeName} hasAnnouncementBar={hasAnnouncementBar} />
      </ConditionalLayoutElements>
    </>
  );
}
