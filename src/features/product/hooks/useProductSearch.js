import { readJson } from '@/lib/readResponse';
import { startTransition, useDeferredValue, useEffect, useState } from 'react';

let suggestionsRequest = null;

/** Categories and trending products, fetched once per visit and shared by both search boxes. */
export function loadSearchSuggestions() {
  suggestionsRequest ??= fetch('/api/search-products?suggest=1')
    .then(readJson)
    .then((result) => {
      if (!result?.success) throw new Error(result?.error || 'Failed to load suggestions');
      return { categories: result.categories || [], trending: result.trending || [] };
    })
    .catch(() => {
      suggestionsRequest = null; // Try again next time the search box is used.
      return { categories: [], trending: [] };
    });

  return suggestionsRequest;
}

/**
 * Live product search for a search box.
 * Nothing is requested until `enabled`, so a page view alone costs no search requests.
 */
export function useProductSearch({ searchTerm, enabled, limit, delayMs = 250 }) {
  const query = useDeferredValue(searchTerm).trim();
  const [suggestions, setSuggestions] = useState({ categories: [], trending: [] });
  const [found, setFound] = useState({ query: '', products: [] });

  useEffect(() => {
    if (!enabled) return undefined;
    let ignore = false;
    loadSearchSuggestions().then((loaded) => {
      if (!ignore) setSuggestions(loaded);
    });
    return () => {
      ignore = true;
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !query) return undefined;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      let products = [];
      try {
        const response = await fetch(`/api/search-products?q=${encodeURIComponent(query)}&limit=${limit}`, {
          signal: controller.signal,
        });
        const result = await readJson(response);
        if (Array.isArray(result?.data)) products = result.data;
      } catch {
        // Failed searches show the "nothing found" message.
      }
      if (!controller.signal.aborted) {
        // Keep typing and dismissing the panel responsive while result cards render.
        startTransition(() => setFound({ query, products }));
      }
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [delayMs, enabled, limit, query]);

  return {
    ...suggestions,
    query,
    products: found.products,
    // True from the first keystroke until the results for the current words arrive.
    isSearching: searchTerm.trim() !== '' && found.query !== searchTerm.trim(),
  };
}
