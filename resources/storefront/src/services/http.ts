/**
 * Data-source switch + small request cache.
 *
 * - Real mode: every call goes through the Sitekit SDK (`@/sitekit-sdk/client`) to Laravel `/api/v1/store`.
 * - Demo mode (VITE_USE_MOCK=true): demo data from `src/data/mock`, loaded lazily so it never ships in the real build.
 */

/** true = demo data, false = real API (production builds set VITE_USE_MOCK=false in .env.production) */
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

/** Simulates network latency in demo mode */
export const mockDelay = <T,>(data: T, ms = 250): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(data)), ms));

const currentLang = () => document.documentElement.lang || 'ar';

const TTL_MS = 5 * 60 * 1000;
const cache = new Map<string, { at: number; promise: Promise<unknown> }>();

/**
 * De-duplicates and caches read requests for 5 minutes, per language.
 * Two components asking for the same data share one request; failed requests are not cached.
 */
export function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const fullKey = `${currentLang()}|${key}`;
  const hit = cache.get(fullKey);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.promise as Promise<T>;

  const promise = load().catch((error: unknown) => {
    cache.delete(fullKey);
    throw error;
  });
  cache.set(fullKey, { at: Date.now(), promise });
  return promise;
}

/** true when an axios error is a 404 (missing car / article) */
export const isNotFound = (e: unknown): boolean => (e as { response?: { status?: number } }).response?.status === 404;
