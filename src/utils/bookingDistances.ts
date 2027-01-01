export interface CoordLike {
  lat?: number | string | null;
  lng?: number | string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
}

export interface BookingDistanceInput {
  pickupDistanceKm?: number | string | null;
  driverToPickupKm?: number | string | null;
  pickupKm?: number | string | null;
  tripDistanceKm?: number | string | null;
  dropKm?: number | string | null;
  distanceKm?: number | string | null;
  pickupLat?: number | string | null;
  pickupLng?: number | string | null;
  dropLat?: number | string | null;
  dropLng?: number | string | null;
  pickupCoords?: CoordLike | null;
  dropCoords?: CoordLike | null;
  pickup?: CoordLike | string | null;
  drop?: CoordLike | string | null;
}

export interface GeoPoint {
  lat: number | string;
  lng: number | string;
}

export interface BookingDistancesResult {
  pickupToDriverKm: string;
  pickupToDropKm: string;
}

export const MITRO_LAST_GPS_KEY = 'mitro_last_gps';

function toValidCoordPair(latRaw: unknown, lngRaw: unknown): {lat: number; lng: number} | null {
  if (latRaw == null || lngRaw == null || latRaw === '' || lngRaw === '') return null;
  const lat = Number(latRaw);
  const lng = Number(lngRaw);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  if (lat === 0 && lng === 0) return null;
  return {lat, lng};
}

export function extractCoord(
  obj: CoordLike | string | null | undefined,
  fallbackLat?: unknown,
  fallbackLng?: unknown
): {lat: number; lng: number} | null {
  const fromFallback = toValidCoordPair(fallbackLat, fallbackLng);
  if (fromFallback) return fromFallback;
  if (!obj || typeof obj !== 'object') return null;
  return (
    toValidCoordPair(obj.lat, obj.lng) ??
    toValidCoordPair(obj.latitude, obj.longitude)
  );
}

export function readStoredDriverGps(): {lat: number; lng: number} | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(MITRO_LAST_GPS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return null;
    const direct = toValidCoordPair(parsed.lat, parsed.lng);
    if (direct) return direct;
    const alt = toValidCoordPair(parsed.latitude, parsed.longitude);
    if (alt) return alt;
    if (parsed.coords && typeof parsed.coords === 'object') {
      return extractCoord(parsed.coords as CoordLike);
    }
    return null;
  } catch {
    return null;
  }
}

export function saveStoredDriverGps(lat: number, lng: number): void {
  if (typeof window === 'undefined') return;
  const valid = toValidCoordPair(lat, lng);
  if (!valid) return;
  try {
    window.localStorage.setItem(
      MITRO_LAST_GPS_KEY,
      JSON.stringify({lat: valid.lat, lng: valid.lng, updatedAt: Date.now()})
    );
  } catch {
    // ignore storage quota errors
  }
}

export function toKm(value: unknown): string | null {
  if (value == null || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return null;
  return num >= 10 ? num.toFixed(1) : num.toFixed(2);
}

export function haversineKm(
  lat1: number | string | null | undefined,
  lon1: number | string | null | undefined,
  lat2: number | string | null | undefined,
  lon2: number | string | null | undefined
): string | null {
  const p1 = toValidCoordPair(lat1, lon1);
  const p2 = toValidCoordPair(lat2, lon2);
  if (!p1 || !p2) return null;
  const R = 6371;
  const dLat = ((p2.lat - p1.lat) * Math.PI) / 180;
  const dLon = ((p2.lng - p1.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((p1.lat * Math.PI) / 180) *
      Math.cos((p2.lat * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  const dist = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  if (!Number.isFinite(dist) || dist <= 0) return null;
  return dist.toFixed(1);
}

export function getBookingDistances(
  booking: BookingDistanceInput = {},
  driverLocation: GeoPoint | null = null
): BookingDistancesResult {
  const driverCoord = driverLocation
    ? toValidCoordPair(driverLocation.lat, driverLocation.lng)
    : null;

  const pickupCoord =
    extractCoord(booking.pickupCoords, booking.pickupLat, booking.pickupLng) ??
    extractCoord(booking.pickup);

  const dropCoord =
    extractCoord(booking.dropCoords, booking.dropLat, booking.dropLng) ??
    extractCoord(booking.drop);

  const pickupToDriverKm =
    toKm(
      booking.pickupDistanceKm ??
        booking.driverToPickupKm ??
        booking.pickupKm
    ) ??
    (driverCoord && pickupCoord
      ? haversineKm(driverCoord.lat, driverCoord.lng, pickupCoord.lat, pickupCoord.lng)
      : null);

  const pickupToDropKm =
    toKm(
      booking.tripDistanceKm ?? booking.dropKm ?? booking.distanceKm
    ) ??
    (pickupCoord && dropCoord
      ? haversineKm(pickupCoord.lat, pickupCoord.lng, dropCoord.lat, dropCoord.lng)
      : null);

  return {
    pickupToDriverKm: pickupToDriverKm ?? '--',
    pickupToDropKm: pickupToDropKm ?? '--',
  };
}
