// Process-local cache for remote lookups. Refreshing a key moves it to the back.
export function createLookupCache(capacity, ttlMs) {
  const entries = new Map();
  return {
    get(key) {
      const entry = entries.get(key);
      if (!entry) return;
      if (entry.expires > Date.now()) return entry.value;
      entries.delete(key);
    },
    set(key, value) {
      entries.delete(key);
      if (entries.size >= capacity) entries.delete(entries.keys().next().value);
      entries.set(key, { value, expires: Date.now() + ttlMs });
    },
  };
}
