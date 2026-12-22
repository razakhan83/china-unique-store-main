import { cacheLife, cacheTag } from 'next/cache';
import { getStoreCategories, getStoreSettings } from "@/lib/data";
import LayoutWrapper from "@/components/LayoutWrapper";
import TrackingScripts from "@/components/TrackingScripts";
import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";

export default async function StoreLayout({ children }) {
  'use cache';
  cacheLife('foreverish');
  cacheTag('categories', 'settings');

  const [categories, settings] = await Promise.all([getStoreCategories(), getStoreSettings()]);

  return (
    <CartProvider>
      <WishlistProvider>
        <LayoutWrapper categories={categories} settings={settings}>
          {children}
        </LayoutWrapper>
        <TrackingScripts
          enabled={settings.trackingEnabled === true}
          facebookPixelId={settings.facebookPixelId}
          tiktokPixelId={settings.tiktokPixelId}
        />
      </WishlistProvider>
    </CartProvider>
  );
}
