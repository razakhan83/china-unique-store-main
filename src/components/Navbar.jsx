'use client';

import { withKeys } from '@/lib/withKeys';
import dynamic from 'next/dynamic';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useMediaQuery, useMounted } from '@/hooks/useClientState';
import { useLinkStatus } from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  ChevronDown,
  LayoutGrid,
  Phone,
  ShoppingBag,
  Tag,
  Heart,
  Home,
  Package,
  MapPin,
  User,
} from 'lucide-react';

import { useCartActions, useCartUi } from '@/features/cart/providers/CartContext';
import { useIsPageInUse } from '@/hooks/useIsPageInUse';
import { Button } from '@/components/ui/button';
import { SITE_NAME } from '@/lib/siteSeo';
import StoreLogo from '@/components/StoreLogo';
import { cn } from '@/lib/utils';

import AnnouncementMarquee from '@/features/settings/components/AnnouncementMarquee';
import Link from '@/components/IntentLink';
import MobileBottomNav from '@/components/MobileBottomNav';
import MyWishlistButton from '@/features/product/components/MyWishlistButton';
import NavbarAutoHide from '@/components/NavbarAutoHide';
import NavbarCartButton from '@/features/cart/components/NavbarCartButton';
import NavbarMenuButton from '@/components/NavbarMenuButton';
import NavbarSearchPanel from '@/features/product/components/NavbarSearchPanel';
import SearchField from '@/features/product/components/SearchField';
import NavbarDesktopAccountControl from '@/features/user/components/NavbarDesktopAccountControl';

// Desktop navigation items: hover tint, pressed state and keyboard focus ring.
const deskNavClass =
  'group relative z-50 inline-flex h-8 cursor-pointer select-none items-center justify-center gap-1.5 rounded-full px-3 outline-none transition-[background-color,color,transform] duration-150 hover:bg-primary/10 hover:text-primary active:scale-[0.96] active:bg-primary/15 focus-visible:ring-2 focus-visible:ring-ring/50';

const navActionButtonClass =
  'nav-icon-button relative rounded-full md:border border-transparent md:border-border/60 bg-transparent md:bg-background p-0 text-foreground transition-[background-color,color,border-color,transform] duration-150 ease-out cursor-pointer hover:border-primary/30 hover:bg-primary/10 hover:text-primary active:scale-[0.92] focus-visible:ring-2 focus-visible:ring-ring/50';

// Feedback while the next page is loading, so a click is never silent.
function NavPending() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      className={cn(
        'pointer-events-none absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-primary transition-opacity duration-150',
        pending ? 'animate-pulse opacity-100' : 'opacity-0',
      )}
    />
  );
}


const MobileSearchOverlay = dynamic(() => import('@/features/product/components/MobileSearchOverlay'), {
  ssr: false,
});

// The menus are prepared once the page is in use. Phones never load the categories menu, computers never load the phone menu.
const NavbarMobileMenu = dynamic(() => import('@/components/NavbarMobileMenu'), { ssr: false });

function DeferredMobileMenu(props) {
  const { isSidebarOpen } = useCartUi();
  const ready = useIsPageInUse();
  return ready || isSidebarOpen ? <NavbarMobileMenu {...props} /> : null;
}

// lazy() rather than dynamic(), so the look-alike button stays in place while it loads.
const NavbarCategoriesMenu = lazy(() => import('@/components/NavbarCategoriesMenu'));

function normalizeAnnouncementItems(messages = [], announcementText = '') {
  const rawMessages = Array.isArray(messages) && messages.length > 0
    ? messages
    : String(announcementText || '')
        .split(/\r?\n|[|•]+/)
        .map((text, index) => ({ id: `legacy-${index + 1}`, text, isActive: true }));

  return rawMessages
    .filter((item) => item?.isActive !== false)
    .map((item) =>
      String(item?.text || '')
        .trim()
        .replace(/Rs\.?\s*2,?500/gi, 'Rs. 2,000')
        .replace(/\b2,?500\b/g, '2,000')
    )
    .filter(Boolean);
}

const BUILT_IN_MENU_LABELS = ['Home', 'Categories', 'All Products', 'Wishlist', 'My Orders', 'Track Order', 'Contact Us'];

/** Menu links the store owner added under Admin > Navigation. */
function ExtraMenuLinks({ items, pathname = '' }) {
  if (!Array.isArray(items)) return null;

  const customItems = items.filter((item) => item?.isEnabled !== false && !BUILT_IN_MENU_LABELS.includes(item.label));

  return withKeys(customItems, (item) => `${item.label}-${item.url}`)
    .map(({ item, key }) => (
      <Link
        key={key}
        href={item.url}
        target={item.openInNewTab ? '_blank' : undefined}
        rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
        className={cn(deskNavClass, pathname === item.url ? 'font-bold text-primary' : 'font-semibold text-foreground/85')}
      >
        <span>{item.label}</span>
      </Link>
    ));
}

function NavbarContent({
  categories,
  storeName = SITE_NAME,
  lightLogoUrl = '',
  darkLogoUrl = '',
  logoScalePercent = 100,
  announcementBarEnabled = true,
  announcementBarText = '',
  announcementBarMessages = [],
  navigationMenuItems = [],
  facebookPageUrl = '',
  instagramUrl = '',
  whatsappNumber = '',
  tiktokPageUrl = '',
}) {
  const router = useRouter();
  const pathname = usePathname();

  const { setActiveCategory, setIsSidebarOpen } = useCartActions();

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  const [isAccountDrawerOpen, setIsAccountDrawerOpen] = useState(false);
  const mounted = useMounted();
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const { data: session } = useSession() || {};

  const closeCategoriesTimeoutRef = useRef(null);

  useEffect(() => {
    return () => {
      if (closeCategoriesTimeoutRef.current) {
        window.clearTimeout(closeCategoriesTimeoutRef.current);
      }
    };
  }, []);

  function revealNavbar() {
    window.dispatchEvent(new CustomEvent('reveal-navbar'));
  }

  function handleCategoryClick(categoryId) {
    setActiveCategory(categoryId);
    setIsSidebarOpen(false);
    setIsCategoriesOpen(false);
    const url = categoryId === 'all' ? '/products' : `/products?category=${categoryId}`;
    router.push(url, { scroll: true });
  }

  function handleSearchOpenChange(open) {
    const nextOpen = open === true;

    if (nextOpen) {
      revealNavbar();
      setIsSidebarOpen(false);
      setIsAccountDrawerOpen(false);
    }

    setIsSearchOpen(nextOpen);
  }

  function handleMobileNavigate(href) {
    setIsSearchOpen(false);
    setIsAccountDrawerOpen(false);
    router.push(href);
  }

  function closePanels() {
    setIsSearchOpen(false);
    setIsAccountDrawerOpen(false);
    setIsCategoriesOpen(false);
    setIsSidebarOpen(false);
  }

  function handleAccountDrawerChange(open) {
    if (open) {
      revealNavbar();
      setIsSearchOpen(false);
      setIsSidebarOpen(false);
    }
    setIsAccountDrawerOpen(open);
  }

  function cancelCategoriesClose() {
    if (closeCategoriesTimeoutRef.current) {
      window.clearTimeout(closeCategoriesTimeoutRef.current);
      closeCategoriesTimeoutRef.current = null;
    }
  }

  function scheduleCategoriesClose() {
    cancelCategoriesClose();
    closeCategoriesTimeoutRef.current = window.setTimeout(() => {
      setIsCategoriesOpen(false);
      closeCategoriesTimeoutRef.current = null;
    }, 120);
  }

  const categoriesHoverProps = {
    onPointerEnter() {
      cancelCategoriesClose();
      setIsCategoriesOpen(true);
      router.prefetch('/categories');
    },
    onPointerLeave: scheduleCategoriesClose,
  };
  const isCategoriesPage = pathname?.startsWith('/categories');
  const categoriesTriggerProps = {
    onClick() {
      setIsCategoriesOpen(false);
      router.push('/categories');
    },
    className: cn(deskNavClass, 'group/button', isCategoriesPage ? 'font-bold text-primary' : 'font-semibold text-foreground/85'),
    children: (
      <>
        <LayoutGrid className="size-3.5 transition-transform duration-200 ease-out group-hover/button:scale-105" strokeWidth={isCategoriesPage ? 2.5 : 2.2} /> Categories
        <ChevronDown className={cn('size-3 transition-transform duration-200 ease-out', isCategoriesOpen && 'rotate-180')} />
      </>
    ),
  };
  // Same look as the real menu, without its code: shown on phones, on the server and while loading.
  const categoriesButton = (
    <div {...categoriesHoverProps}>
      <button type="button" {...categoriesTriggerProps} />
    </div>
  );
  const announcementItems = normalizeAnnouncementItems(announcementBarMessages, announcementBarText);
  const isHomePage = pathname === '/';
  const showAnnouncementBar = isHomePage && announcementBarEnabled && announcementItems.length > 0;

  if (pathname?.startsWith('/checkout')) {
    return null;
  }

  return (
    <>
      <NavbarAutoHide isPanelOpen={isSearchOpen || isAccountDrawerOpen} />
      <div className="navbar-shell sticky top-0 z-[200] translate-y-0 overflow-visible bg-card shadow-[0_1px_0_color-mix(in_oklab,var(--color-border)_72%,white)] transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)] in-data-[nav-hidden=true]:-translate-y-full">
      {showAnnouncementBar ? (
        <div className="relative flex min-h-7 md:min-h-8 items-center bg-primary py-1 md:py-1.5 text-primary-foreground shadow-[inset_0_-1px_0_rgba(255,255,255,0.08)] before:absolute before:-top-px before:left-0 before:right-0 before:h-px before:bg-primary before:content-['']">
          <AnnouncementMarquee items={announcementItems} />
        </div>
      ) : null}

      <div className="relative z-50">
          <header className="relative z-[60] mx-auto flex h-14 md:h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 xl:px-10">
            <div className="flex items-center gap-4 lg:gap-8 shrink-0">
              <NavbarMenuButton />

              <StoreLogo
                storeName={storeName}
                lightLogoUrl={lightLogoUrl}
                darkLogoUrl={darkLogoUrl}
                logoScalePercent={logoScalePercent * 0.85}
                variant="light-surface"
                priority
                onClick={closePanels}
                className="absolute left-1/2 -translate-x-1/2 md:static md:left-auto md:translate-x-0 cursor-pointer"
              />
            </div>

            {/* Center Zone: Search (Desktop only) */}
            <div className="hidden md:block flex-1 w-full mx-6 xl:mx-10">
              <NavbarSearchPanel placeholder="Search products" />
            </div>

            {/* Right Zone: Actions */}
            <div className="flex items-center gap-2 md:gap-4 shrink-0">
              {/* Desktop Wishlist Button */}
              <div className="hidden md:flex items-center">
                <MyWishlistButton iconOnly className={navActionButtonClass} />
              </div>

              <NavbarCartButton className={navActionButtonClass} />

              <NavbarDesktopAccountControl navActionButtonClass={navActionButtonClass} />
            </div>
          </header>

          <MobileSearchOverlay 
            open={isSearchOpen}
            onOpenChange={setIsSearchOpen}
          />

          {/* Top Secondary Navbar (now below header) */}
          <div className="hidden md:flex relative z-40 bg-muted/30 py-1.5 border-y border-border/50">
            <div className="mx-auto flex w-full max-w-7xl items-center justify-center px-4 sm:px-6 xl:px-10 text-[13px] font-semibold text-foreground/85">
              <div className="flex flex-wrap items-center justify-center gap-1.5 xl:gap-2.5">
                {/* Home Link */}
                <Link 
                  href="/" 
                  className={cn(
                    deskNavClass,
                    pathname === '/' ? "font-bold text-primary" : "font-semibold text-foreground/85"
                  )}
                >
                  <Home className="size-3.5" strokeWidth={pathname === '/' ? 2.5 : 2.2} /> Home
                  <NavPending />
                </Link>

                {/* Categories Dropdown & Direct Link */}
                <Suspense
                  fallback={categoriesButton}
                >
                  {isDesktop ? (
                    <NavbarCategoriesMenu
                      open={isCategoriesOpen}
                      onOpenChange={setIsCategoriesOpen}
                      hoverProps={categoriesHoverProps}
                      triggerProps={categoriesTriggerProps}
                      categories={categories}
                    />
                  ) : (
                    categoriesButton
                  )}
                </Suspense>

                {/* All Products */}
                <Link 
                  href="/products" 
                  className={cn(
                    deskNavClass,
                    pathname === '/products' ? "font-bold text-primary" : "font-semibold text-foreground/85"
                  )}
                >
                  <ShoppingBag className="size-3.5" strokeWidth={pathname === '/products' ? 2.5 : 2.2} /> All Products
                  <NavPending />
                </Link>

                {/* Orders / Track Order */}
                {mounted && session ? (
                  <Link 
                    href="/orders" 
                    className={cn(
                      deskNavClass,
                      pathname?.startsWith('/orders') ? "font-bold text-primary" : "font-semibold text-foreground/85"
                    )}
                  >
                    <Package className="size-3.5" strokeWidth={pathname?.startsWith('/orders') ? 2.5 : 2.2} /> My Orders
                    <NavPending />
                  </Link>
                ) : (
                  <Link 
                    href="/orders" 
                    className={cn(
                      deskNavClass,
                      pathname?.startsWith('/orders') ? "font-bold text-primary" : "font-semibold text-foreground/85"
                    )}
                  >
                    <MapPin className="size-3.5" strokeWidth={pathname?.startsWith('/orders') ? 2.5 : 2.2} /> Track Order
                    <NavPending />
                  </Link>
                )}

                {/* Wishlist */}
                <Link 
                  href="/wishlist" 
                  className={cn(
                    deskNavClass,
                    pathname?.startsWith('/wishlist') ? "font-bold text-primary" : "font-semibold text-foreground/85"
                  )}
                >
                  <Heart className="size-3.5" strokeWidth={pathname?.startsWith('/wishlist') ? 2.5 : 2.2} /> Wishlist
                  <NavPending />
                </Link>

                {/* Dollar Store */}
                <Link 
                  href="/products?price=under300" 
                  className={cn(
                    deskNavClass,
                    "font-semibold text-foreground/85"
                  )}
                >
                  <Tag className="size-3.5" strokeWidth={2.2} /> Dollar Store
                  <NavPending />
                </Link>

                {/* Contact Us */}
                <Link 
                  href="/contact-us" 
                  className={cn(
                    deskNavClass,
                    pathname === '/contact-us' || pathname === '/about-us' || pathname === '/faq'
                      ? "font-bold text-primary" 
                      : "font-semibold text-foreground/85"
                  )}
                >
                  <Phone className="size-3.5" strokeWidth={pathname === '/contact-us' ? 2.5 : 2.2} /> Contact Us
                  <NavPending />
                </Link>

                <ExtraMenuLinks items={navigationMenuItems} pathname={pathname} />
              </div>
            </div>
          </div>
        </div>

      {mounted && !isDesktop ? (
        <DeferredMobileMenu
          hasAnnouncementBar={showAnnouncementBar}
          pathname={pathname}
          categories={categories}
          handleCategoryClick={handleCategoryClick}
          facebookPageUrl={facebookPageUrl}
          instagramUrl={instagramUrl}
          whatsappNumber={whatsappNumber}
          tiktokPageUrl={tiktokPageUrl}
        />
      ) : null}

      </div>

      <MobileBottomNav
        pathname={pathname}
        isSearchOpen={isSearchOpen}
        onSearchOpenChange={handleSearchOpenChange}
        accountOpen={isAccountDrawerOpen}
        onAccountOpenChange={handleAccountDrawerChange}
        onNavigate={handleMobileNavigate}
      />
    </>
  );
}

/**
 * What the page shows until the full navbar has arrived. It must look the same, or the page jumps.
 * It cannot know which page it is on, so CSS hides its announcement bar everywhere but on the home page.
 */
function NavbarStaticShell({
  storeName = SITE_NAME,
  lightLogoUrl = '',
  darkLogoUrl = '',
  logoScalePercent = 100,
  announcementBarEnabled = true,
  announcementBarText = '',
  announcementBarMessages = [],
  navigationMenuItems = [],
}) {
  const announcementItems = normalizeAnnouncementItems(announcementBarMessages, announcementBarText);

  return (
    <div className="navbar-shell sticky top-0 z-[200] overflow-visible bg-card shadow-[0_1px_0_color-mix(in_oklab,var(--color-border)_72%,white)]">
      {announcementBarEnabled && announcementItems.length > 0 ? (
        <div className="home-only-announcement relative flex min-h-7 md:min-h-8 items-center bg-primary py-1 md:py-1.5 text-primary-foreground shadow-[inset_0_-1px_0_rgba(255,255,255,0.08)]">
          <AnnouncementMarquee items={announcementItems} />
        </div>
      ) : null}
      <div className="relative z-50">
        <header className="relative z-[60] mx-auto flex h-14 md:h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 xl:px-10">
          <div className="flex items-center gap-4 lg:gap-8 shrink-0">
            <Button variant="ghost" size="icon" aria-label="Open menu" className="md:hidden relative">
              <span className="relative flex size-6 items-center justify-center">
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="absolute inset-0 size-full opacity-100 scale-100 rotate-0">
                  <line x1="4" y1="6" x2="16" y2="6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                  <line x1="4" y1="12" x2="20" y2="12" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                  <line x1="4" y1="18" x2="18" y2="18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                </svg>
              </span>
            </Button>

            <StoreLogo
              storeName={storeName}
              lightLogoUrl={lightLogoUrl}
              darkLogoUrl={darkLogoUrl}
              logoScalePercent={logoScalePercent * 0.85}
              variant="light-surface"
              priority
              className="absolute left-1/2 -translate-x-1/2 md:static md:left-auto md:translate-x-0 cursor-pointer"
            />
          </div>

          <div className="hidden md:block flex-1 w-full mx-6 xl:mx-10">
            <SearchField value="" onChange={() => {}} />
          </div>

          <div className="flex items-center gap-2 md:gap-4 shrink-0">
            <div className="hidden md:flex items-center">
              <MyWishlistButton iconOnly className={navActionButtonClass} />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-lg"
              className={navActionButtonClass}
              aria-label="Open cart"
              title="Cart"
            >
              <span className="relative flex size-5 md:size-[1.65rem] items-center justify-center">
                <ShoppingBag strokeWidth={1.5} className="size-full" />
              </span>
            </Button>

            <div className="hidden md:block">
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                className={navActionButtonClass}
                aria-label="Account"
              >
                <span className="relative flex size-6 items-center justify-center">
                  <User strokeWidth={1.5} className="size-[1.45rem]" />
                </span>
              </Button>
            </div>
          </div>
        </header>

        <div className="hidden md:flex relative z-40 bg-muted/30 py-1.5 border-y border-border/50">
          <div className="mx-auto flex w-full max-w-7xl items-center justify-center px-4 sm:px-6 xl:px-10 text-[13px] font-semibold text-foreground/85">
            <div className="flex flex-wrap items-center justify-center gap-1.5 xl:gap-2.5">
              <Link href="/" className={cn(deskNavClass, 'font-semibold text-foreground/85')}>
                <Home className="size-3.5" strokeWidth={2.2} /> Home
                <NavPending />
              </Link>
              <Link href="/categories" className={cn(deskNavClass, 'font-semibold text-foreground/85')}>
                <LayoutGrid className="size-3.5" strokeWidth={2.2} /> Categories
                <ChevronDown className="size-3" />
              </Link>
              <Link href="/products" className={cn(deskNavClass, 'font-semibold text-foreground/85')}>
                <ShoppingBag className="size-3.5" strokeWidth={2.2} /> All Products
                <NavPending />
              </Link>
              <Link href="/orders" className={cn(deskNavClass, 'font-semibold text-foreground/85')}>
                <MapPin className="size-3.5" strokeWidth={2.2} /> Track Order
                <NavPending />
              </Link>
              <Link href="/wishlist" className={cn(deskNavClass, 'font-semibold text-foreground/85')}>
                <Heart className="size-3.5" strokeWidth={2.2} /> Wishlist
                <NavPending />
              </Link>
              <Link href="/products?price=under300" className={cn(deskNavClass, 'font-semibold text-foreground/85')}>
                <Tag className="size-3.5" strokeWidth={2.2} /> Dollar Store
                <NavPending />
              </Link>
              <Link href="/contact-us" className={cn(deskNavClass, 'font-semibold text-foreground/85')}>
                <Phone className="size-3.5" strokeWidth={2.2} /> Contact Us
                <NavPending />
              </Link>
              <ExtraMenuLinks items={navigationMenuItems} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Navbar({
  categories = [],
  storeName = SITE_NAME,
  lightLogoUrl = '',
  darkLogoUrl = '',
  logoScalePercent = 100,
  announcementBarEnabled = true,
  announcementBarText = '',
  announcementBarMessages = [],
  navigationMenuItems = [],
  facebookPageUrl = '',
  instagramUrl = '',
  whatsappNumber = '',
  tiktokPageUrl = '',
}) {
  return (
    <Suspense
      fallback={
        <NavbarStaticShell
          storeName={storeName}
          lightLogoUrl={lightLogoUrl}
          darkLogoUrl={darkLogoUrl}
          logoScalePercent={logoScalePercent}
          announcementBarEnabled={announcementBarEnabled}
          announcementBarText={announcementBarText}
          announcementBarMessages={announcementBarMessages}
          navigationMenuItems={navigationMenuItems}
        />
      }
    >
      <NavbarContent
        categories={categories}
        storeName={storeName}
        lightLogoUrl={lightLogoUrl}
        darkLogoUrl={darkLogoUrl}
        logoScalePercent={logoScalePercent}
        announcementBarEnabled={announcementBarEnabled}
        announcementBarText={announcementBarText}
        announcementBarMessages={announcementBarMessages}
        navigationMenuItems={navigationMenuItems}
        facebookPageUrl={facebookPageUrl}
        instagramUrl={instagramUrl}
        whatsappNumber={whatsappNumber}
        tiktokPageUrl={tiktokPageUrl}
      />
    </Suspense>
  );
}
