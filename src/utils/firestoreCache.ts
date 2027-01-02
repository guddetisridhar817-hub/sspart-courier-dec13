import {clearCachedData, clearCachedPrefix, setCachedData} from './swrLiveSync';

export const DEFAULT_CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutes
export const STATIC_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours for rate cards, categories, banners
export const FIRESTORE_PAGE_LIMIT = 20;
export const ADMIN_DRIVERS_FETCH_LIMIT = 500;

export interface CacheEnvelope<T> {
  key: string;
  data: T;
  savedAt: number;
}

export type DriverStatusFilter = 'all' | 'pending' | 'approved' | 'rejected';
export type BookingStatusFilter = 'all' | 'pending' | 'accepted' | 'completed';

export const CACHE_PREFIX = {
  bookings: 'sspart_cache_bookings_',
  legacyBookings: 'sspart_cache_legacy_bookings_',
  dispatches: 'sspart_cache_dispatches_',
  partners: 'sspart_cache_partners_',
  technicians: 'sspart_cache_technicians_',
  captains: 'sspart_cache_captains_',
  drivers: 'sspart_cache_drivers_',
  driversSummary: 'sspart_cache_drivers_summary_',
  customers: 'sspart_cache_customers_',
  customersTotalCount: 'sspart_cache_customers_count_',
  partnerLivePending: 'sspart_cache_partner_live_pending_',
  partnerLiveMine: 'sspart_cache_partner_live_mine_',
  appConfig: 'sspart_cache_app_config',
  rateCard: 'sspart_cache_rate_card',
  liveCourierRates: 'sspart_cache_live_courier_rates',
  staticCatalog: 'sspart_cache_static_catalog',
  trackingPartner: 'sspart_cache_tracking_partner_',
} as const;

export const CACHE_KEYS = {
  bookings: (status: BookingStatusFilter = 'all') => `${CACHE_PREFIX.bookings}${status}`,
  legacyBookings: (status: BookingStatusFilter = 'all') =>
    `${CACHE_PREFIX.legacyBookings}${status}`,
  dispatches: () => `${CACHE_PREFIX.dispatches}all`,
  partners: (status: DriverStatusFilter = 'all') => `${CACHE_PREFIX.partners}${status}`,
  technicians: (status: DriverStatusFilter = 'all') => `${CACHE_PREFIX.technicians}${status}`,
  captains: (status: DriverStatusFilter = 'all') => `${CACHE_PREFIX.captains}${status}`,
  drivers: (status: DriverStatusFilter = 'all') => `${CACHE_PREFIX.drivers}${status}`,
  driversSummary: () => `${CACHE_PREFIX.driversSummary}global`,
  customers: () => `${CACHE_PREFIX.customers}all`,
  customersTotalCount: () => `${CACHE_PREFIX.customersTotalCount}all`,
  partnerLivePending: (vehicleCategory: string = 'all') =>
    `${CACHE_PREFIX.partnerLivePending}${vehicleCategory || 'all'}`,
  partnerLiveMine: (uid: string) => `${CACHE_PREFIX.partnerLiveMine}${uid || 'anon'}`,
  appConfig: () => CACHE_PREFIX.appConfig,
  rateCard: () => CACHE_PREFIX.rateCard,
  liveCourierRates: () => CACHE_PREFIX.liveCourierRates,
  staticCatalog: () => CACHE_PREFIX.staticCatalog,
  trackingPartner: (key: string) => `${CACHE_PREFIX.trackingPartner}${key}`,
} as const;

// In-memory cache layered over sessionStorage for zero-read tab switches within TTL
const memoryCache = new Map<string, CacheEnvelope<unknown>>();

export function getDriverStatusQueryValues(
  status: Exclude<DriverStatusFilter, 'all'>
): string[] {
  if (status === 'approved') return ['approved', 'Approved', 'active'];
  if (status === 'rejected') return ['rejected', 'Rejected'];
  return ['pending', 'Pending'];
}

export function getBookingStatusQueryValues(
  status: Exclude<BookingStatusFilter, 'all'>
): string[] {
  if (status === 'pending') return ['pending', 'available', 'searching_rider'];
  if (status === 'accepted') return ['accepted', 'picked_up', 'out_for_delivery', 'in_progress'];
  return ['completed', 'delivered'];
}

function stripLargeDataUrls(value: unknown): unknown {
  if (typeof value === 'string') {
    if (value.startsWith('data:') && value.length > 2048) {
      return '';
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(stripLargeDataUrls);
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = stripLargeDataUrls(v);
    }
    return out;
  }
  return value;
}

function getStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function getPersistentStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readPersistentCache<T>(
  key: string,
  ttlMs: number = STATIC_CACHE_TTL_MS
): CacheEnvelope<T> | null {
  const memHit = memoryCache.get(key);
  if (memHit && Date.now() - memHit.savedAt <= ttlMs) {
    return memHit as CacheEnvelope<T>;
  }

  const storage = getPersistentStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CacheEnvelope<T>> | null;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.key !== key ||
      typeof parsed.savedAt !== 'number' ||
      !Number.isFinite(parsed.savedAt) ||
      !('data' in parsed)
    ) {
      return null;
    }
    if (Date.now() - parsed.savedAt > ttlMs) {
      return null;
    }
    const envelope: CacheEnvelope<T> = {
      key: parsed.key,
      data: parsed.data as T,
      savedAt: parsed.savedAt,
    };
    memoryCache.set(key, envelope);
    return envelope;
  } catch {
    return null;
  }
}

export function writePersistentCache<T>(
  key: string,
  data: T,
  savedAt: number = Date.now()
): number {
  const envelope: CacheEnvelope<T> = {key, data, savedAt};
  memoryCache.set(key, envelope);

  const storage = getPersistentStorage();
  if (!storage) return savedAt;
  try {
    storage.setItem(key, JSON.stringify(envelope));
  } catch {
    try {
      const compactEnvelope: CacheEnvelope<unknown> = {
        key,
        data: stripLargeDataUrls(data),
        savedAt,
      };
      storage.setItem(key, JSON.stringify(compactEnvelope));
    } catch {
      // Ignore storage errors if browser storage is full/disabled
    }
  }
  return savedAt;
}

export function readCache<T>(
  key: string,
  ttlMs: number = DEFAULT_CACHE_TTL_MS
): CacheEnvelope<T> | null {
  const memHit = memoryCache.get(key);
  if (memHit && Date.now() - memHit.savedAt <= ttlMs) {
    return memHit as CacheEnvelope<T>;
  }

  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CacheEnvelope<T>> | null;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.key !== key ||
      typeof parsed.savedAt !== 'number' ||
      !Number.isFinite(parsed.savedAt) ||
      !('data' in parsed)
    ) {
      return null;
    }
    if (Date.now() - parsed.savedAt > ttlMs) {
      return null;
    }
    const envelope: CacheEnvelope<T> = {
      key: parsed.key,
      data: parsed.data as T,
      savedAt: parsed.savedAt,
    };
    memoryCache.set(key, envelope);
    return envelope;
  } catch {
    return null;
  }
}

export function writeCache<T>(
  key: string,
  data: T,
  savedAt: number = Date.now(),
  broadcast = true
): number {
  const envelope: CacheEnvelope<T> = {key, data, savedAt};
  memoryCache.set(key, envelope);
  setCachedData(key, data, broadcast, savedAt);

  const storage = getStorage();
  if (!storage) return savedAt;
  try {
    storage.setItem(key, JSON.stringify(envelope));
  } catch {
    try {
      const compactEnvelope: CacheEnvelope<unknown> = {
        key,
        data: stripLargeDataUrls(data),
        savedAt,
      };
      storage.setItem(key, JSON.stringify(compactEnvelope));
    } catch {
      // Ignore storage errors if browser storage is full/disabled
    }
  }
  return savedAt;
}

export function updateCache<T>(key: string, updater: (prev: T) => T): void {
  const existing = readCache<T>(key, Number.MAX_SAFE_INTEGER);
  if (!existing) return;
  const nextData = updater(existing.data);
  writeCache(key, nextData, existing.savedAt);
}

export function updateCachePrefix<T>(prefix: string, updater: (prev: T) => T): void {
  const matched = new Set<string>();
  for (const k of memoryCache.keys()) {
    if (k.startsWith(prefix)) matched.add(k);
  }
  const storage = getStorage();
  if (storage) {
    try {
      for (let i = 0; i < storage.length; i += 1) {
        const k = storage.key(i);
        if (k && k.startsWith(prefix)) matched.add(k);
      }
    } catch {
      // Ignore storage iteration failures
    }
  }
  for (const key of matched) {
    updateCache<T>(key, updater);
  }
}

export function clearCache(key: string, broadcast = true): void {
  memoryCache.delete(key);
  clearCachedData(key, broadcast);
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

export function clearCachePrefix(prefix: string, broadcast = true): void {
  for (const k of Array.from(memoryCache.keys())) {
    if (k.startsWith(prefix)) memoryCache.delete(k);
  }
  clearCachedPrefix(prefix, broadcast);
  const storage = getStorage();
  if (!storage) return;
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < storage.length; i += 1) {
      const k = storage.key(i);
      if (k && k.startsWith(prefix)) toRemove.push(k);
    }
    toRemove.forEach((k) => storage.removeItem(k));
  } catch {
    // Ignore storage errors
  }
}

export function formatCacheTime(savedAt: number | null | undefined, lang: 'te' | 'en'): string {
  if (!savedAt || !Number.isFinite(savedAt)) return '';
  try {
    const timeStr = new Date(savedAt).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    return lang === 'te' ? `చివరిగా అప్‌డేట్: ${timeStr}` : `Updated: ${timeStr}`;
  } catch {
    return '';
  }
}
