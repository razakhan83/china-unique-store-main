import WishlistClient from '@/features/product/components/WishlistClient';

export const metadata = {
  title: 'My Wishlist',
  description: 'Review your saved products and add them to cart anytime.',
  robots: { index: false, follow: false },
};

export default function WishlistPage() {
  return (
    <div className="store-container min-h-screen pb-16 pt-6 md:pt-8">
      <h1 className="type-page mb-6 text-foreground">My wishlist</h1>
      <WishlistClient />
    </div>
  );
}
