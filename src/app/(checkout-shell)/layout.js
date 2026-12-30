import { Suspense } from 'react';
import { cacheLife, cacheTag } from 'next/cache';

import { CartProvider } from '@/features/cart/providers/CartContext';
import TrackingScripts from '@/features/analytics/components/TrackingScripts';
import { settingsTags } from '@/features/settings/settings-cache';
import { getStoreSettings } from '@/features/settings/settings-queries';

/** Minimal shell for /checkout: skips Navbar, Footer, MobileBottomNav, WishlistProvider, and CartDrawer. */
async function CheckoutChrome({ children }) {
  'use cache';
  cacheLife('foreverish');
  cacheTag(settingsTags.all);

  const settings = await getStoreSettings();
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
        <main id="store-main" tabIndex={-1} className="flex-1 outline-none min-h-screen overflow-x-clip store-fade">
          {children}
        </main>
      </div>
      <Suspense>
        <TrackingScripts
          enabled={settings.trackingEnabled === true}
          facebookPixelId={settings.facebookPixelId}
          tiktokPixelId={settings.tiktokPixelId}
        />
      </Suspense>
    </>
  );
}

export default function CheckoutShellLayout({ children }) {
  return (
    <CartProvider>
      <CheckoutChrome>{children}</CheckoutChrome>
    </CartProvider>
  );
}
