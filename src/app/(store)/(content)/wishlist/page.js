import WishlistClient from '@/features/product/components/WishlistClient';

export const metadata = {
  title: 'My Wishlist',
  description: 'Review your saved products and add them to cart anytime.',
  robots: { index: false, follow: false },
};

export default function WishlistPage() {
  return (
    <main className="min-h-screen bg-background pb-16 pt-8">
      <div className="container mx-auto max-w-7xl px-4">
        <div className="mb-8">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">My Wishlist</h1>
          <p className="mt-2 text-muted-foreground">Saved picks ready to revisit or add straight to your cart.</p>
        </div>
        <WishlistClient />
      </div>
    </main>
  );
}
