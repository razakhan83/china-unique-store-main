import CartPageClient from './CartPageClient';
import { getStoreSettings } from '@/lib/data';

export const metadata = {
  title: 'Shopping Cart',
  description: 'Review your items, calculate delivery rates, and proceed to checkout.',
  robots: { index: false, follow: false },
};

export default async function CartPage() {
  const settings = await getStoreSettings().catch(() => ({}));

  return (
    <main className="min-h-screen bg-background pb-16 pt-6 sm:pt-8">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <CartPageClient
          whatsappNumber={settings?.whatsappNumber || ''}
          storeName={settings?.storeName || 'China Unique Store'}
          freeShippingThreshold={Number(settings?.freeShippingThreshold) || 0}
          karachiFee={Number(settings?.karachiDeliveryFee) || 200}
          outsideKarachiFee={Number(settings?.outsideKarachiDeliveryFee) || 300}
        />
      </div>
    </main>
  );
}
