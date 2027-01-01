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
}

export interface GeoPoint {
  lat: number | string;
  lng: number | string;
}

export interface BookingDistancesResult {
  pickupToDriverKm: string;
  pickupToDropKm: string;
}

export function toKm(value: unknown): string | null {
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
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null;
  const coords = [lat1, lon1, lat2, lon2].map(Number);
  if (coords.some((n) => !Number.isFinite(n))) return null;
  const R = 6371;
  const dLat = ((coords[2] - coords[0]) * Math.PI) / 180;
  const dLon = ((coords[3] - coords[1]) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((coords[0] * Math.PI) / 180) *
      Math.cos((coords[2] * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return (R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1);
}

export function getBookingDistances(
  booking: BookingDistanceInput = {},
  driverLocation: GeoPoint | null = null
): BookingDistancesResult {
  const pickupToDriverKm =
    toKm(
      booking.pickupDistanceKm ??
        booking.driverToPickupKm ??
        booking.pickupKm
    ) ??
    (driverLocation &&
    booking.pickupLat != null &&
    booking.pickupLng != null
      ? haversineKm(
          driverLocation.lat,
          driverLocation.lng,
          booking.pickupLat,
          booking.pickupLng
        )
      : null);

  const pickupToDropKm =
    toKm(
      booking.tripDistanceKm ?? booking.dropKm ?? booking.distanceKm
    ) ??
    (booking.pickupLat != null &&
    booking.pickupLng != null &&
    booking.dropLat != null &&
    booking.dropLng != null
      ? haversineKm(
          booking.pickupLat,
          booking.pickupLng,
          booking.dropLat,
          booking.dropLng
        )
      : null);

  return {
    pickupToDriverKm: pickupToDriverKm ?? "--",
    pickupToDropKm: pickupToDropKm ?? "--",
  };
}
