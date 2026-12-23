'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import SearchField from '@/features/product/components/SearchField';
import { useOnChange } from '@/hooks/useClientState';
import { loadSearchSuggestions, useProductSearch } from '@/features/product/hooks/useProductSearch';
import { trackSearchEvent } from '@/features/analytics/analytics-client-tracking';

/**
 * On /search the box shows the words being searched for.
 * It is a component of its own because reading the address keeps everything up to the nearest
 * Suspense boundary out of the prebuilt HTML, which used to be the whole navbar.
 */
function SearchWordsFromUrl({ onChange }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const words = pathname === '/search' ? searchParams.get('q') || searchParams.get('search') || '' : null;

  useEffect(() => {
    if (words !== null) onChange(words);
  }, [onChange, words]);

  return null;
}

export default function NavbarSearchPanel({ placeholder = 'Search products' }) {
  const router = useRouter();
  const pathname = usePathname();
  const containerRef = useRef(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const { categories, trending, products, isSearching } = useProductSearch({
    searchTerm,
    enabled: isFocused,
    limit: 5,
  });

  useOnChange(pathname, () => setIsFocused(false));

  // Close the suggestions on a click outside or on Escape.
  useEffect(() => {
    if (!isFocused) return undefined;

    function handlePointerDown(event) {
      if (!containerRef.current?.contains(event.target)) setIsFocused(false);
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') setIsFocused(false);
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFocused]);

  function goTo(href) {
    setIsFocused(false);
    router.push(href, { scroll: true });
  }

  function handleSubmit(event) {
    event.preventDefault();
    const query = searchTerm.trim();
    if (!query) return;

    trackSearchEvent({ searchString: query });
    document.activeElement?.blur?.();
    goTo(`/search?q=${encodeURIComponent(query)}`);
  }

  return (
    <div ref={containerRef} className="relative w-full" onPointerEnter={loadSearchSuggestions}>
      <Suspense>
        <SearchWordsFromUrl onChange={setSearchTerm} />
      </Suspense>
      <SearchField
        value={searchTerm}
        onChange={(event) => {
          setSearchTerm(event.target.value);
          setIsFocused(true);
        }}
        onSubmit={handleSubmit}
        onClear={() => {
          setSearchTerm('');
          setIsFocused(true);
        }}
        onFocus={() => setIsFocused(true)}
        isFocused={isFocused}
        products={products}
        categories={categories}
        trending={trending}
        isLoading={isSearching}
        placeholder={placeholder}
        onSelectCategory={(category) => goTo(`/products?category=${encodeURIComponent(category.slug || category.id)}`)}
        onSelectProduct={(product) => goTo(`/products/${product.slug || product._id}`)}
      />
    </div>
  );
}
