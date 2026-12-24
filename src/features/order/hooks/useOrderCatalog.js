import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { productKeys } from '@/features/product/product-cache';
import { readJson } from '@/lib/readResponse';

async function loadCatalog(url) {
  const result = await readJson(await fetch(url));
  return result.products ?? [];
}

export function useOrderCatalog(enabled, search, initialProducts) {
  const query = enabled ? search.trim() : '';
  const [settledQuery, setSettledQuery] = useState('');
  useEffect(() => {
    if (!query) return;
    const timer = setTimeout(() => setSettledQuery(query), 250);
    return () => clearTimeout(timer);
  }, [query]);

  // Separate cache keys keep slower responses from replacing a newer search.
  const ready = enabled && (!query || settledQuery === query);
  const { data } = useSWR(ready ? productKeys.catalog(query, 40) : null, loadCatalog, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });
  return data ?? (query ? [] : initialProducts ?? []);
}
