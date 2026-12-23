import { useEffect, useState } from 'react';
import useSWR from 'swr';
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
  const url = query
    ? `/api/admin/products/catalog?q=${encodeURIComponent(query)}&limit=40`
    : '/api/admin/products/catalog?limit=40';
  const { data } = useSWR(ready ? url : null, loadCatalog, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });
  return data ?? (query ? [] : initialProducts ?? []);
}
