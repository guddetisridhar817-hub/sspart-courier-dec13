import React, {useEffect, useState} from 'react';
import {
  extractCoord,
  getBookingDistances,
  readStoredDriverGps,
  saveStoredDriverGps,
  toKm,
  type CoordLike,
  type GeoPoint,
} from '../utils/bookingDistances';
import {tryResolveLocalityCoord} from '../constants';

export interface SarathiCenterBooking {
  id?: string;
  serviceType?: string;
  fare?: number | string | null;
  pickupAddress?: string;
  dropAddress?: string;
  pickupToDriverKm?: string | number | null;
  pickupToDropKm?: string | number | null;
  pickupDistanceKm?: string | number | null;
  driverToPickupKm?: string | number | null;
  pickupKm?: string | number | null;
  tripDistanceKm?: string | number | null;
  dropKm?: string | number | null;
  distanceKm?: string | number | null;
  pickupLat?: number | string | null;
  pickupLng?: number | string | null;
  dropLat?: number | string | null;
  dropLng?: number | string | null;
  pickupCoords?: CoordLike | null;
  dropCoords?: CoordLike | null;
  pickup?: CoordLike | string | null;
  drop?: CoordLike | string | null;
}

interface SarathiBookingCenterModalProps {
  booking: SarathiCenterBooking | null;
  driverLocation?: GeoPoint | null;
  onAccept?: (booking: SarathiCenterBooking) => void;
  onSkip?: (booking: SarathiCenterBooking) => void;
  isAccepting?: boolean;
}

function normalizeKmDisplay(value: unknown, fallbackValue?: unknown): string {
  const fromPrimary = toKm(value);
  if (fromPrimary) return `${fromPrimary} km`;
  const fromFallback = toKm(fallbackValue);
  if (fromFallback) return `${fromFallback} km`;
  return 'Calc...';
}

export default function SarathiBookingCenterModal({
  booking,
  driverLocation = null,
  onAccept,
  onSkip,
  isAccepting = false,
}: SarathiBookingCenterModalProps) {
  const [fallbackGps, setFallbackGps] = useState<{lat: number; lng: number} | null>(() =>
    readStoredDriverGps()
  );

  useEffect(() => {
    if (!booking) return;

    if (driverLocation) {
      const lat = Number(driverLocation.lat);
      const lng = Number(driverLocation.lng);
      if (Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0)) {
        saveStoredDriverGps(lat, lng);
        setFallbackGps({lat, lng});
        return;
      }
    }

    const stored = readStoredDriverGps();
    if (stored) {
      setFallbackGps(stored);
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    let cancelled = false;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (cancelled) return;
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        if (Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0)) {
          saveStoredDriverGps(lat, lng);
          setFallbackGps({lat, lng});
        }
      },
      () => {
        // Keep stored mitro_last_gps or Calc... fallback silently
      },
      {enableHighAccuracy: true, timeout: 6000, maximumAge: 60000}
    );

    return () => {
      cancelled = true;
    };
  }, [booking?.id, driverLocation?.lat, driverLocation?.lng]);

  if (!booking) return null;

  const effectiveDriverLocation: GeoPoint | null =
    driverLocation &&
    Number.isFinite(Number(driverLocation.lat)) &&
    Number.isFinite(Number(driverLocation.lng)) &&
    !(Number(driverLocation.lat) === 0 && Number(driverLocation.lng) === 0)
      ? driverLocation
      : fallbackGps;

  const resolvedPickupCoord =
    extractCoord(booking.pickupCoords, booking.pickupLat, booking.pickupLng) ??
    extractCoord(booking.pickup) ??
    tryResolveLocalityCoord(booking.pickupAddress);

  const resolvedDropCoord =
    extractCoord(booking.dropCoords, booking.dropLat, booking.dropLng) ??
    extractCoord(booking.drop) ??
    tryResolveLocalityCoord(booking.dropAddress);

  const computed = getBookingDistances(
    {
      ...booking,
      pickupCoords: resolvedPickupCoord ?? booking.pickupCoords,
      dropCoords: resolvedDropCoord ?? booking.dropCoords,
      pickupLat: resolvedPickupCoord?.lat ?? booking.pickupLat,
      pickupLng: resolvedPickupCoord?.lng ?? booking.pickupLng,
      dropLat: resolvedDropCoord?.lat ?? booking.dropLat,
      dropLng: resolvedDropCoord?.lng ?? booking.dropLng,
    },
    effectiveDriverLocation
  );

  const pickupDistanceText = normalizeKmDisplay(
    computed.pickupToDriverKm !== '--' ? computed.pickupToDriverKm : booking.pickupToDriverKm,
    booking.pickupKm ?? booking.pickupDistanceKm ?? booking.driverToPickupKm
  );

  const dropDistanceText = normalizeKmDisplay(
    computed.pickupToDropKm !== '--' ? computed.pickupToDropKm : booking.pickupToDropKm,
    booking.distanceKm ?? booking.tripDistanceKm ?? booking.dropKm
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Incoming Booking"
      className="fixed inset-0 z-[1050] flex items-center justify-center bg-black/55 px-3 py-6"
    >
      <div className="w-full max-w-md rounded-2xl border-2 border-black bg-white p-4 text-black shadow-2xl">
        {/* Header: Service + Big Fare */}
        <div className="flex items-center justify-between gap-2 border-b border-gray-200 pb-2.5">
          <span className="rounded-lg bg-amber-300 px-3 py-1 text-sm font-black uppercase text-black truncate">
            {booking.serviceType || 'SPOTDELIVERY'}
          </span>
          <span className="text-3xl font-black leading-none text-emerald-900 shrink-0 tabular-nums">
            ₹{booking.fare ?? '--'}
          </span>
        </div>

        {/* Always-visible Driver->Pickup & Pickup->Drop Distances */}
        <div className="mt-2.5 space-y-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-black text-emerald-900">
              మీ నుండి Pickup:
            </span>
            <span className="text-base font-black text-black tabular-nums">
              {pickupDistanceText}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-emerald-200/80 pt-1.5">
            <span className="text-sm font-black text-gray-800">
              Pickup → Drop:
            </span>
            <span className="text-base font-black text-black tabular-nums">
              {dropDistanceText}
            </span>
          </div>
        </div>

        {/* Pickup & Drop */}
        <div className="mt-3 space-y-2.5">
          <div className="rounded-xl bg-gray-50 p-3">
            <div className="text-xs font-black uppercase text-emerald-800">
              Pickup
            </div>
            <div className="mt-0.5 text-lg font-extrabold leading-snug text-black break-words">
              {booking.pickupAddress || '-'}
            </div>
          </div>

          <div className="rounded-xl bg-gray-50 p-3">
            <div className="text-xs font-black uppercase text-rose-800">
              Drop
            </div>
            <div className="mt-0.5 text-lg font-extrabold leading-snug text-black break-words">
              {booking.dropAddress || '-'}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={isAccepting}
            onClick={() => onSkip?.(booking)}
            className="rounded-xl border-2 border-black bg-white py-3 text-xl font-black text-black disabled:opacity-60 cursor-pointer"
          >
            Skip
          </button>
          <button
            type="button"
            disabled={isAccepting}
            onClick={() => onAccept?.(booking)}
            className="rounded-xl bg-emerald-800 py-3 text-xl font-black text-white disabled:bg-slate-400 cursor-pointer"
          >
            {isAccepting ? '...' : 'Accept'}
          </button>
        </div>
      </div>
    </div>
  );
}
