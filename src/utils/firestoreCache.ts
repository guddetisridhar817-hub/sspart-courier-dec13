export const DEFAULT_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const FIRESTORE_PAGE_LIMIT = 25;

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
  customers: 'sspart_cache_customers_',
  customersTotalCount: 'sspart_cache_customers_count_',
  partnerLivePending: 'sspart_cache_partner_live_pending_',
  partnerLiveMine: 'sspart_cache_partner_live_mine_',
  appConfig: 'sspart_cache_app_config',
  rateCard: 'sspart_cache_rate_card',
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
  customers: () => `${CACHE_PREFIX.customers}all`,
  customersTotalCount: () => `${CACHE_PREFIX.customersTotalCount}all`,
  partnerLivePending: (vehicleCategory: string = 'all') =>
    `${CACHE_PREFIX.partnerLivePending}${vehicleCategory || 'all'}`,
  partnerLiveMine: (uid: string) => `${CACHE_PREFIX.partnerLiveMine}${uid || 'anon'}`,
  appConfig: () => CACHE_PREFIX.appConfig,
  rateCard: () => CACHE_PREFIX.rateCard,
  trackingPartner: (key: string) => `${CACHE_PREFIX.trackingPartner}${key}`,
} as const;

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

export function readCache<T>(
  key: string,
  ttlMs: number = DEFAULT_CACHE_TTL_MS
): CacheEnvelope<T> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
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
    return {
      key: parsed.key,
      data: parsed.data as T,
      savedAt: parsed.savedAt,
    };
  } catch {
    return null;
  }
}

export function writeCache<T>(key: string, data: T, savedAt: number = Date.now()): number {
  if (typeof window === 'undefined') return savedAt;
  const envelope: CacheEnvelope<T> = {key, data, savedAt};
  try {
    window.localStorage.setItem(key, JSON.stringify(envelope));
  } catch {
    // Handle QuotaExceededError (e.g. inline base64 KYC docs) by stripping large data URLs
    try {
      const compactEnvelope: CacheEnvelope<unknown> = {
        key,
        data: stripLargeDataUrls(data),
        savedAt,
      };
      window.localStorage.setItem(key, JSON.stringify(compactEnvelope));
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
  if (typeof window === 'undefined') return;
  const matchingKeys: string[] = [];
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(prefix)) {
        matchingKeys.push(k);
      }
    }
  } catch {
    return;
  }
  for (const key of matchingKeys) {
    updateCache<T>(key, updater);
  }
}

export function clearCache(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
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
