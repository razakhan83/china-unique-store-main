import CartPageClient from '@/features/cart/components/CartPageClient';
import { getStoreSettings } from '@/features/settings/settings-queries';

/** The settings are cached, so this is part of the static page. The cart itself is read in the browser. */
export async function Cart() {
  const settings = await getStoreSettings().catch(() => ({}));

  return (
    <CartPageClient
      whatsappNumber={settings?.whatsappNumber || ''}
      storeName={settings?.storeName || 'China Unique Store'}
      freeShippingThreshold={Number(settings?.freeShippingThreshold) || 0}
      karachiFee={Number(settings?.karachiDeliveryFee) || 200}
      outsideKarachiFee={Number(settings?.outsideKarachiDeliveryFee) || 300}
    />
  );
}
