/**
 * Lightweight client-side Stale-While-Revalidate cache for Admin Portal views.
 * Eliminates blank spinner flashes when switching between sidebar tabs while still
 * silently refreshing fresh Supabase data in the background.
 */

interface CacheEntry<T> {
  data: T;
  savedAt: number;
}

const DEFAULT_TTL_MS = 35_000;
const store = new Map<string, CacheEntry<unknown>>();

export function getAdminCache<T>(key: string, maxAgeMs = DEFAULT_TTL_MS): T | null {
  const hit = store.get(key);
  if (!hit) return null;
  if (Date.now() - hit.savedAt > maxAgeMs) {
    store.delete(key);
    return null;
  }
  return hit.data as T;
}

export function setAdminCache<T>(key: string, data: T): void {
  store.set(key, { data, savedAt: Date.now() });
}

export function invalidateAdminCache(prefix?: string): void {
  if (!prefix) {
    store.clear();
    return;
  }
  for (const k of store.keys()) {
    if (k.startsWith(prefix)) {
      store.delete(k);
    }
  }
}
