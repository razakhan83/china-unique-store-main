'use client';

import { useState } from 'react';
import Link from '@/components/IntentLink';
import { useSession } from 'next-auth/react';
import { LayoutGrid, LogOut, Phone, Store, Tag, User } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { buttonVariants } from '@/components/ui/button-variants';
import { SidebarMenu, SidebarMenuItem } from '@/components/ui/sidebar';
import FacebookIcon from '@/components/icons/FacebookIcon';
import InstagramIcon from '@/components/icons/InstagramIcon';
import TikTokIcon from '@/components/icons/TikTokIcon';
import WhatsAppIcon from '@/components/icons/WhatsAppIcon';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import LogoutDialog from '@/features/user/components/LogoutDialog';
import { useIntentPrefetch } from '@/hooks/useIntentPrefetch';
import { normalizeSocialUrl } from '@/features/settings/settings-social';
import { createWhatsAppUrl } from '@/lib/whatsapp';
import { cn } from '@/lib/utils';
import dynamic from 'next/dynamic';

const MyOrdersButton = dynamic(() => import('@/features/order/components/MyOrdersButton'), { ssr: false });
const MyWishlistButton = dynamic(() => import('@/features/product/components/MyWishlistButton'), { ssr: false });

// The two Button rows bring their own height, gap and icon size, hence the resets.
const menuRowClass = (active) => cn(
  'flex h-12 w-full items-center justify-start gap-3 rounded-lg border-0 px-3 text-left text-base font-medium transition-[color,background-color,scale] duration-150 hover:bg-muted active:bg-muted [&_svg]:size-5!',
  active ? 'bg-primary-soft text-primary hover:bg-primary-soft' : 'text-foreground',
);

const tabButtonClass = (active) => cn(
  'inline-flex h-full flex-1 items-center justify-center rounded-md px-1.5 py-0.5 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
  active ? 'bg-background text-foreground shadow-sm' : 'text-foreground/60 hover:text-foreground',
);

const socialLinkClass = 'inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-primary active:bg-muted';

export default function MobileMenuContent({
  pathname,
  categories = [],
  activeCategory,
  handleCategoryClick,
  setIsSidebarOpen,
  facebookPageUrl = '',
  instagramUrl = '',
  whatsappNumber = '',
  tiktokPageUrl = '',
}) {
  const { data: session } = useSession();
  const intentProps = useIntentPrefetch();
  const [activeTab, setActiveTab] = useState('menu');
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const cleanFacebook = normalizeSocialUrl(facebookPageUrl);
  const cleanInstagram = normalizeSocialUrl(instagramUrl);
  const cleanWhatsApp = createWhatsAppUrl(whatsappNumber);
  const cleanTikTok = normalizeSocialUrl(tiktokPageUrl);
  const hasSocials = Boolean(cleanFacebook || cleanInstagram || cleanWhatsApp || cleanTikTok);

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden">
      <div className="shrink-0 px-4 pt-3 pb-1">
        <div role="tablist" aria-label="Menu sections" className="grid h-11 w-full grid-cols-2 items-center rounded-lg bg-muted p-[3px] text-muted-foreground">
          <button
            type="button"
            role="tab"
            id="mobile-menu-tab-menu"
            aria-selected={activeTab === 'menu'}
            aria-controls="mobile-menu-panel-menu"
            onClick={() => setActiveTab('menu')}
            className={tabButtonClass(activeTab === 'menu')}
          >
            Menu
          </button>
          <button
            type="button"
            role="tab"
            id="mobile-menu-tab-categories"
            aria-selected={activeTab === 'categories'}
            aria-controls="mobile-menu-panel-categories"
            onClick={() => setActiveTab('categories')}
            className={tabButtonClass(activeTab === 'categories')}
          >
            Categories
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 relative overflow-hidden">
        <div
          role="tabpanel"
          id="mobile-menu-panel-menu"
          aria-labelledby="mobile-menu-tab-menu"
          hidden={activeTab !== 'menu'}
          className="m-0 h-full overflow-y-auto overscroll-contain px-3 py-2 focus-visible:outline-none"
        >
          <SidebarMenu className="gap-0.5">
            <SidebarMenuItem>
              <Link href="/" onClick={() => setIsSidebarOpen(false)} className={menuRowClass(pathname === '/')}>
                <Store />
                Home
              </Link>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <Link href="/products" onClick={() => setIsSidebarOpen(false)} className={menuRowClass(pathname === '/products')}>
                <LayoutGrid />
                All products
              </Link>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <Link href="/products?price=under300" onClick={() => setIsSidebarOpen(false)} className={menuRowClass(false)}>
                <Tag />
                Dollar store
              </Link>
            </SidebarMenuItem>
            <SidebarMenuItem className="flex items-center">
              <MyOrdersButton
                isMobile
                className={menuRowClass(pathname.startsWith('/orders'))}
              />
            </SidebarMenuItem>

            <SidebarMenuItem className="flex items-center">
              <MyWishlistButton
                isMobile
                className={menuRowClass(pathname.startsWith('/wishlist'))}
              />
            </SidebarMenuItem>

            <SidebarMenuItem>
              <Link href="/contact-us" onClick={() => setIsSidebarOpen(false)} className={menuRowClass(pathname === '/contact-us')}>
                <Phone />
                Contact us
              </Link>
            </SidebarMenuItem>
          </SidebarMenu>
        </div>

        <div
          role="tabpanel"
          id="mobile-menu-panel-categories"
          aria-labelledby="mobile-menu-tab-categories"
          hidden={activeTab !== 'categories'}
          className="m-0 h-full overflow-y-auto overscroll-contain px-3 py-2 focus-visible:outline-none"
        >
          <SidebarMenu className="gap-0.5">
            {categories.map((category) => (
              <SidebarMenuItem key={category.id}>
                <button
                  type="button"
                  {...intentProps(`/products?category=${category.id}`)}
                  onClick={() => handleCategoryClick(category.id)}
                  className={menuRowClass(activeCategory === category.id)}
                >
                  <span className="truncate">{category.label}</span>
                </button>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </div>
      </div>

      <div className="flex shrink-0 flex-col gap-2 border-t border-border p-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
        {!session ? (
          <Link href="/auth/signin" onClick={() => setIsSidebarOpen(false)} className={cn(buttonVariants(), 'w-full')}>
            <User data-icon="inline-start" />
            Sign in or register
          </Link>
        ) : (
          <div className="flex items-center gap-3">
            <Avatar className="size-9">
              <AvatarFallback>{(session.user?.name || session.user?.email || 'U')[0]?.toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">{session.user?.name || 'Account'}</p>
              <p className="truncate text-xs text-muted-foreground">{session.user?.email || ''}</p>
            </div>
            <Button type="button" variant="destructive" onClick={() => setLogoutConfirmOpen(true)}>
              <LogOut data-icon="inline-start" />
              Log out
            </Button>
          </div>
        )}

        {hasSocials ? (
          <div className="flex items-center justify-center gap-1">
            {cleanFacebook ? (
              <a href={cleanFacebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className={socialLinkClass}>
                <FacebookIcon className="size-5" />
              </a>
            ) : null}
            {cleanWhatsApp ? (
              <a href={cleanWhatsApp} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className={socialLinkClass}>
                <WhatsAppIcon className="size-5" />
              </a>
            ) : null}
            {cleanInstagram ? (
              <a href={cleanInstagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className={socialLinkClass}>
                <InstagramIcon className="size-5" />
              </a>
            ) : null}
            {cleanTikTok ? (
              <a href={cleanTikTok} target="_blank" rel="noopener noreferrer" aria-label="TikTok" className={socialLinkClass}>
                <TikTokIcon className="size-5" />
              </a>
            ) : null}
          </div>
        ) : null}
      </div>

      <LogoutDialog
        open={logoutConfirmOpen}
        onOpenChange={setLogoutConfirmOpen}
        onConfirm={() => setIsSidebarOpen(false)}
      />
    </div>
  );
}
