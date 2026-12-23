import { StoreShell } from '@/components/StoreShell';
import { CartProvider } from '@/features/cart/providers/CartContext';
import { WishlistProvider } from '@/features/product/providers/WishlistContext';

export default function StoreLayout({ children }) {
  return (
    <CartProvider>
      <WishlistProvider>
        <StoreShell>{children}</StoreShell>
      </WishlistProvider>
    </CartProvider>
  );
}
