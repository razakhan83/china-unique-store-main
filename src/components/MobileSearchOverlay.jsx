'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LayoutGrid, Search, TrendingUp, X } from 'lucide-react';

import ProductCard from '@/components/ProductCard';
import ProductCardSkeleton from '@/components/ProductCardSkeleton';
import { useOnChange } from '@/hooks/useClientState';
import { useProductSearch } from '@/hooks/useProductSearch';
import { trackSearchEvent } from '@/lib/clientTracking';

const RESULT_LIMIT = 12;

export default function MobileSearchOverlay({ open, onOpenChange }) {
  const router = useRouter();
  const inputRef = useRef(null);
  const [searchTerm, setSearchTerm] = useState('');
  const { categories, trending, products, isSearching } = useProductSearch({
    searchTerm,
    enabled: open,
    limit: RESULT_LIMIT,
    delayMs: 300,
  });

  useOnChange(open, (isOpen) => {
    if (!isOpen) setSearchTerm('');
  });

  useEffect(() => {
    if (!open) return undefined;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 100);
    return () => window.clearTimeout(timer);
  }, [open]);

  function goTo(href) {
    onOpenChange(false);
    router.push(href, { scroll: true });
  }

  function handleSearchSubmit(event) {
    event.preventDefault();
    const query = searchTerm.trim();
    if (!query) return;

    trackSearchEvent({ searchString: query });
    goTo(`/search?q=${encodeURIComponent(query)}`);
  }

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 bg-background/95 animate-in fade-in-0 duration-300 md:hidden" style={{ zIndex: 300 }} onClick={() => onOpenChange(false)} />
      <div className="fixed inset-0 bg-background w-full h-[100dvh] flex flex-col animate-in slide-in-from-bottom-[100%] duration-300 ease-out focus:outline-none md:hidden" style={{ zIndex: 300 }}>
          <div className="flex items-center gap-3 p-3 border-b border-border/40 bg-background sticky top-0 z-10 shrink-0">
            <form onSubmit={handleSearchSubmit} className="flex-1 relative flex items-center">
              <Search className="absolute left-3.5 size-4.5 text-muted-foreground/70" />
              <input 
                ref={inputRef}
                id="mobile-search-input"
                name="search"
                type="search"
                aria-label="Search products"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSearchSubmit(e);
                  }
                }}
                placeholder="Search products"
                className="w-full h-11 pl-10 pr-9 bg-muted/40 border border-transparent focus:bg-background focus:border-primary/30 focus:ring-[3px] focus:ring-primary/10 rounded-full text-[15px] transition outline-none"
              />
              {searchTerm && (
                <button type="button" onClick={() => setSearchTerm('')} className="absolute right-3 p-1 text-muted-foreground hover:text-foreground">
                  <X className="size-4.5" />
                </button>
              )}
              <button type="submit" className="sr-only" tabIndex={-1} aria-hidden="true">Search</button>
            </form>
            <button onClick={() => onOpenChange(false)} className="text-[15px] font-medium px-1 py-2 text-foreground active:opacity-70 transition-opacity">
              Cancel
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto overscroll-contain pb-[calc(env(safe-area-inset-bottom)+5.5rem)]">
            {searchTerm.trim() === '' ? (
              <div className="p-5 flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2 text-foreground/80">
                    <LayoutGrid className="size-4.5 text-primary" />
                    <h3 className="font-semibold text-sm uppercase tracking-wider">Popular categories</h3>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {categories.map((category) => (
                      <button 
                        key={category.id || category.slug}
                        onClick={() => goTo(`/products?category=${encodeURIComponent(category.slug || category.id)}`)}
                        className="px-3.5 py-2 bg-muted/40 hover:bg-muted border border-border/40 rounded-full text-sm font-medium transition-colors active:scale-95"
                      >
                        {category.label || category.name}
                      </button>
                    ))}
                  </div>
                </div>
                
                <div className="flex flex-col gap-3 pt-2">
                  <div className="flex items-center gap-2 text-foreground/80">
                    <TrendingUp className="size-4 text-primary" />
                    <h3 className="font-semibold text-sm uppercase tracking-wider">Trending products</h3>
                  </div>
                  <div className="flex flex-col gap-1">
                    {trending.map((product) => (
                      <button 
                        key={product._id || product.id}
                        onClick={() => goTo(`/products/${product.slug || product._id}`)}
                        className="flex items-center p-3 bg-muted/30 rounded-xl border border-border/40 text-left active:scale-[0.98] transition-transform"
                      >
                        <span className="text-sm font-medium line-clamp-1">{product.Name || product.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : isSearching ? (
              <div className="p-3">
                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <ProductCardSkeleton key={i} />
                  ))}
                </div>
              </div>
            ) : products.length > 0 ? (
              <div className="p-3 animate-in fade-in duration-300">
                <div className="flex items-center justify-between mb-3 px-1">
                  <p className="text-sm font-medium text-muted-foreground">Showing {products.length} results</p>
                  <button onClick={handleSearchSubmit} className="text-sm font-semibold text-primary">View All</button>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  {products.map((product) => (
                    <div key={product._id} onClick={() => onOpenChange(false)}>
                      <ProductCard product={product} />
                    </div>
                  ))}
                </div>
                {products.length === RESULT_LIMIT && (
                  <div className="mt-4 pb-6 px-1">
                    <button 
                      onClick={handleSearchSubmit}
                      className="w-full py-3.5 bg-muted/50 hover:bg-muted text-foreground font-semibold rounded-xl transition-colors border border-border/50"
                    >
                      See more results for &quot;{searchTerm.trim()}&quot;
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center p-8 pt-20 text-center animate-in fade-in duration-300">
                <div className="flex size-16 items-center justify-center rounded-full bg-muted mb-4">
                  <Search className="size-8 text-muted-foreground/60" />
                </div>
                <h3 className="text-lg font-bold text-foreground mb-2">No results found</h3>
                <p className="text-sm text-muted-foreground max-w-[250px] mx-auto">
                  We couldn&apos;t find anything matching &quot;{searchTerm.trim()}&quot;. Try a category name or a different keyword.
                </p>
              </div>
            )}
          </div>
      </div>
    </>
  );
}
