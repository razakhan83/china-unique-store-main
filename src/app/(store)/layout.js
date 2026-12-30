import { StoreShell } from '@/components/StoreShell';
import { IntentPrefetchProvider } from '@/components/IntentPrefetchProvider';
import { CartProvider } from '@/features/cart/providers/CartContext';
import { WishlistProvider } from '@/features/product/providers/WishlistContext';

export default function StoreLayout({ children }) {
  return (
    <IntentPrefetchProvider>
      <CartProvider>
        <WishlistProvider>
          <StoreShell>{children}</StoreShell>
        </WishlistProvider>
      </CartProvider>
    </IntentPrefetchProvider>
  );
}
