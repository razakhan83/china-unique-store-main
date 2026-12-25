'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronRight, Search, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group';
import ProductCard, { ProductCardSkeleton } from '@/features/product/components/ProductCard';
import { useOnChange } from '@/hooks/useClientState';
import { useProductSearch } from '@/features/product/hooks/useProductSearch';
import { cn } from '@/lib/utils';
import { trackSearchEvent } from '@/features/analytics/analytics-client-tracking';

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

  function goTo(href) {
    onOpenChange(false);
    router.push(href, { scroll: true });
  }

  function clearSearch() {
    setSearchTerm('');
    inputRef.current?.focus();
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
      <div role="dialog" aria-label="Search" onKeyDown={(event) => { if (event.key === 'Escape') onOpenChange(false); }} className="fixed inset-0 bg-background w-full h-[100dvh] flex flex-col motion-safe:animate-in fade-in slide-in-from-bottom-4 transition-none duration-150 ease-out focus:outline-none md:hidden" style={{ zIndex: 300 }}>
          <div className="sticky top-0 z-10 flex shrink-0 items-center gap-1 bg-background py-2 pl-4 pr-1">
            <form onSubmit={handleSearchSubmit} className="min-w-0 flex-1">
              <InputGroup>
                <InputGroupAddon className="pl-3.5">
                  <Search aria-hidden />
                </InputGroupAddon>
                <InputGroupInput
                  ref={inputRef}
                  autoFocus
                  id="mobile-search-input"
                  name="search"
                  type="search"
                  enterKeyHint="search"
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
                  className="h-full focus-visible:bg-transparent [&::-webkit-search-cancel-button]:hidden"
                />
                {searchTerm ? (
                  <InputGroupAddon align="inline-end" className="py-0 pr-0 has-[>button]:mr-0">
                    <InputGroupButton size="sm" aria-label="Clear search" onClick={clearSearch} className="size-10.5 px-0">
                      <X />
                    </InputGroupButton>
                  </InputGroupAddon>
                ) : null}
              </InputGroup>
              <button type="submit" className="sr-only" tabIndex={-1} aria-hidden="true">Search</button>
            </form>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} className="px-3">
              Cancel
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain pb-[calc(env(safe-area-inset-bottom)+5.5rem)]">
            {searchTerm.trim() === '' ? (
              <div className="flex flex-col gap-8 px-4 py-4">
                <div className="flex flex-col gap-3">
                  <h2 className="type-title">Popular categories</h2>
                  <div className="flex flex-wrap gap-2">
                    {categories.map((category) => (
                      <Button
                        type="button"
                        variant="soft"
                        key={category.id || category.slug}
                        onClick={() => goTo(`/products?category=${encodeURIComponent(category.slug || category.id)}`)}
                        className="rounded-full font-medium"
                      >
                        {category.label || category.name}
                      </Button>
                    ))}
                  </div>
                </div>
                
                <div className="flex flex-col gap-1">
                  <h2 className="type-title">Trending products</h2>
                  <div className="flex flex-col divide-y divide-border">
                    {trending.map((product) => (
                      <button
                        type="button"
                        key={product._id || product.id}
                        onClick={() => goTo(`/products/${product.slug || product._id}`)}
                        className="flex min-h-12 items-center justify-between gap-3 py-2 text-left active:scale-100"
                      >
                        <span className="min-w-0 truncate text-base">{product.Name || product.name}</span>
                        <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : isSearching && products.length === 0 ? (
              <div className="px-4 py-3">
                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <ProductCardSkeleton key={i} />
                  ))}
                </div>
              </div>
            ) : products.length > 0 ? (
              <div aria-busy={isSearching} className={cn("px-4 py-3 transition-opacity motion-safe:animate-in fade-in duration-200", isSearching && "opacity-50")}>
                <div className="flex items-center mb-2 justify-between">
                  <p className="text-sm font-medium text-muted-foreground">{products.length === RESULT_LIMIT ? 'Top' : 'Showing'} {products.length} {products.length === 1 ? 'result' : 'results'}</p>
                  <Button type="button" variant="link" onClick={handleSearchSubmit} className="-mr-4">View all</Button>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  {products.map((product) => (
                    <ProductCard key={product._id} product={product} onNavigate={() => onOpenChange(false)} />
                  ))}
                </div>
                {products.length === RESULT_LIMIT && (
                  <Button type="button" variant="outline" size="lg" onClick={handleSearchSubmit} className="mt-4 w-full min-w-0">
                    <span className="truncate">See more results for &ldquo;{searchTerm.trim()}&rdquo;</span>
                  </Button>
                )}
              </div>
            ) : (
              <Empty className="border-0 pt-20">
                <EmptyHeader>
                  <EmptyTitle className="type-title" role="status">No products found</EmptyTitle>
                  <EmptyDescription className="wrap-anywhere">
                    We couldn&apos;t find anything matching &ldquo;{searchTerm.trim()}&rdquo;. Try a category name or a different keyword.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
          </div>
      </div>
  );
}
