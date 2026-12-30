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
  ShoppingBag,
  UserRound,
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
import MobileBottomNavLinks from '@/components/MobileBottomNavLinks';
import MyWishlistButton from '@/features/product/components/MyWishlistButton';
import NavbarAutoHide from '@/components/NavbarAutoHide';
import NavbarCartButton from '@/features/cart/components/NavbarCartButton';
import NavbarMenuButton, { MenuIcon } from '@/components/NavbarMenuButton';
import NavbarSearchPanel from '@/features/product/components/NavbarSearchPanel';
import SearchField from '@/features/product/components/SearchField';
import NavbarDesktopAccountControl from '@/features/user/components/NavbarDesktopAccountControl';

// Desktop navigation items: hover tint, pressed state and keyboard focus ring.
const deskNavClass =
  'relative inline-flex h-9 cursor-pointer select-none items-center justify-center gap-1 rounded-full px-3 font-medium outline-none transition-[background-color,color,scale] duration-150 hover:bg-primary-soft hover:text-primary active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-ring';

// Same weight either way: a bolder current page would shift its neighbours.
const deskNavStateClass = (active) => (active ? 'bg-primary-soft text-primary' : 'text-foreground');

const navActionButtonClass = 'relative overflow-visible rounded-full hover:bg-primary-soft hover:text-primary';

// Shared by the full navbar and its placeholder, so the two cannot drift apart. The outer glyphs, not the
// buttons around them, line up with the edges of the page.
const headerRowClass = 'store-container relative z-[60] flex h-14 items-center justify-between gap-4 md:h-16 md:gap-6 lg:gap-10';
const headerLogoClass = 'absolute left-1/2 -translate-x-1/2 md:static md:translate-x-0';
const headerSearchClass = 'hidden min-w-0 max-w-2xl flex-1 md:block';
const headerActionsClass = '-mr-2.5 flex shrink-0 items-center md:gap-1';
const linkRowClass = 'store-container flex flex-wrap items-center justify-center gap-x-1 -mt-[3px] pb-[7px] text-sm';

function AnnouncementBar({ items }) {
  return (
    <div className="announcement-bar relative flex min-h-7 items-center bg-primary py-1 text-primary-foreground before:absolute before:inset-x-0 before:-top-px before:h-px before:bg-primary before:content-[''] md:min-h-8 md:py-1.5">
      <AnnouncementMarquee items={items} />
    </div>
  );
}

// A tint behind the link while its page is loading, so a click is never silent.
function NavPending() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      className={cn(
        'pointer-events-none absolute inset-0 rounded-full bg-primary/10 transition-opacity duration-150',
        pending ? 'opacity-100' : 'opacity-0',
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
        className={cn(deskNavClass, deskNavStateClass(pathname === item.url))}
        aria-current={pathname === item.url ? 'page' : undefined}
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

  const { setActiveCategory, setIsCartOpen, setIsSidebarOpen } = useCartActions();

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

  // The browser's Back and Forward buttons change the page under an open panel. Links close panels themselves.
  useEffect(() => {
    const closeAll = () => {
      setIsCartOpen(false);
      setIsSidebarOpen(false);
      setIsSearchOpen(false);
      setIsAccountDrawerOpen(false);
      setIsCategoriesOpen(false);
    };
    window.addEventListener('popstate', closeAll);
    return () => window.removeEventListener('popstate', closeAll);
  }, [setIsCartOpen, setIsSidebarOpen]);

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
    className: cn(deskNavClass, deskNavStateClass(isCategoriesPage)),
    children: (
      <>
        Categories
        <ChevronDown className={cn('size-4 transition-[rotate] duration-200', isCategoriesOpen && 'rotate-180')} />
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
  const showAnnouncementBar = announcementBarEnabled && announcementItems.length > 0;

  return (
    <>
      <NavbarAutoHide isPanelOpen={isSearchOpen || isAccountDrawerOpen} />
      <div className="navbar-shell sticky top-0 z-[200] translate-y-0 overflow-visible bg-card transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)] data-[nav-hidden=true]:-translate-y-full">
      {showAnnouncementBar ? (
        <AnnouncementBar items={announcementItems} />
      ) : null}

      <div className="relative z-50">
          <header className={headerRowClass}>
            <NavbarMenuButton />

            <StoreLogo
              storeName={storeName}
              lightLogoUrl={lightLogoUrl}
              darkLogoUrl={darkLogoUrl}
              logoScalePercent={logoScalePercent * 0.85}
              variant="light-surface"
              priority
              onClick={closePanels}
              className={headerLogoClass}
            />

            <div className={headerSearchClass}>
              <NavbarSearchPanel placeholder="Search products" />
            </div>

            <div className={headerActionsClass}>
              <MyWishlistButton iconOnly className={cn(navActionButtonClass, 'hidden md:inline-flex')} />
              <NavbarCartButton className={navActionButtonClass} />
              <NavbarDesktopAccountControl navActionButtonClass={navActionButtonClass} />
            </div>
          </header>

          {(!isDesktop && mounted) || isSearchOpen ? (
            <MobileSearchOverlay
              open={isSearchOpen}
              onOpenChange={setIsSearchOpen}
            />
          ) : null}

          <div className="relative z-40 hidden md:block">
            <div className={linkRowClass}>
              <Link
                href="/"
                aria-current={pathname === '/' ? 'page' : undefined}
                className={cn(deskNavClass, deskNavStateClass(pathname === '/'))}
              >
                Home
                <NavPending />
              </Link>

              <Suspense fallback={categoriesButton}>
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

              <Link
                href="/products"
                aria-current={pathname === '/products' ? 'page' : undefined}
                className={cn(deskNavClass, deskNavStateClass(pathname === '/products'))}
              >
                All products
                <NavPending />
              </Link>

              {mounted && session ? (
                <Link
                  href="/orders"
                  aria-current={pathname?.startsWith('/orders') ? 'page' : undefined}
                  className={cn(deskNavClass, deskNavStateClass(pathname?.startsWith('/orders')))}
                >
                  My orders
                  <NavPending />
                </Link>
              ) : (
                <Link
                  href="/orders"
                  aria-current={pathname?.startsWith('/orders') ? 'page' : undefined}
                  className={cn(deskNavClass, deskNavStateClass(pathname?.startsWith('/orders')))}
                >
                  Track order
                  <NavPending />
                </Link>
              )}

              <Link
                href="/wishlist"
                aria-current={pathname?.startsWith('/wishlist') ? 'page' : undefined}
                className={cn(deskNavClass, deskNavStateClass(pathname?.startsWith('/wishlist')))}
              >
                Wishlist
                <NavPending />
              </Link>

              <Link
                href="/products?price=under300"
                className={cn(deskNavClass, deskNavStateClass(false))}
              >
                Dollar store
                <NavPending />
              </Link>

              <Link
                href="/contact-us"
                aria-current={pathname === '/contact-us' ? 'page' : undefined}
                className={cn(deskNavClass, deskNavStateClass(pathname === '/contact-us' || pathname === '/about-us' || pathname === '/faq'))}
              >
                Contact us
                <NavPending />
              </Link>

              <ExtraMenuLinks items={navigationMenuItems} pathname={pathname} />
            </div>
          </div>
        </div>

      {mounted && !isDesktop ? (
        <DeferredMobileMenu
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

/** What the page shows until the full navbar has arrived. It must look the same, or the page jumps. */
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
    <div className="navbar-shell sticky top-0 z-[200] overflow-visible bg-card">
      {announcementBarEnabled && announcementItems.length > 0 ? (
        <AnnouncementBar items={announcementItems} />
      ) : null}
      <div className="relative z-50">
        <header className={headerRowClass}>
          <Button variant="ghost" size="icon" aria-label="Open menu" className="-ml-2.5 rounded-full md:hidden">
            <MenuIcon className="size-6" />
          </Button>

          <StoreLogo
            storeName={storeName}
            lightLogoUrl={lightLogoUrl}
            darkLogoUrl={darkLogoUrl}
            logoScalePercent={logoScalePercent * 0.85}
            variant="light-surface"
            priority
            className={headerLogoClass}
          />

          <div className={headerSearchClass}>
            <SearchField value="" onChange={() => {}} />
          </div>

          <div className={headerActionsClass}>
            <MyWishlistButton iconOnly className={cn(navActionButtonClass, 'hidden md:inline-flex')} />
            <Button type="button" variant="ghost" size="icon" className={navActionButtonClass} aria-label="Open cart" title="Cart">
              <ShoppingBag className="size-6" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={cn(navActionButtonClass, 'hidden md:inline-flex')}
              aria-label="Account"
            >
              <UserRound className="size-6" />
            </Button>
          </div>
        </header>

        <div className="relative z-40 hidden md:block">
          <div className={linkRowClass}>
            <Link href="/" className={cn(deskNavClass, deskNavStateClass(false))}>
              Home
              <NavPending />
            </Link>
            <Link href="/categories" className={cn(deskNavClass, deskNavStateClass(false))}>
              Categories
              <ChevronDown className="size-4" />
            </Link>
            <Link href="/products" className={cn(deskNavClass, deskNavStateClass(false))}>
              All products
              <NavPending />
            </Link>
            <Link href="/orders" className={cn(deskNavClass, deskNavStateClass(false))}>
              Track order
              <NavPending />
            </Link>
            <Link href="/wishlist" className={cn(deskNavClass, deskNavStateClass(false))}>
              Wishlist
              <NavPending />
            </Link>
            <Link href="/products?price=under300" className={cn(deskNavClass, deskNavStateClass(false))}>
              Dollar store
              <NavPending />
            </Link>
            <Link href="/contact-us" className={cn(deskNavClass, deskNavStateClass(false))}>
              Contact us
              <NavPending />
            </Link>
            <ExtraMenuLinks items={navigationMenuItems} />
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
        <>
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
          <MobileBottomNavLinks />
        </>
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
