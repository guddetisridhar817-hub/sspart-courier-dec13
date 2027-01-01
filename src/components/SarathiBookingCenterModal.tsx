import React from 'react';
import {getBookingDistances, type GeoPoint} from '../utils/bookingDistances';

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
}

interface SarathiBookingCenterModalProps {
  booking: SarathiCenterBooking | null;
  driverLocation?: GeoPoint | null;
  onAccept?: (booking: SarathiCenterBooking) => void;
  onSkip?: (booking: SarathiCenterBooking) => void;
  isAccepting?: boolean;
}

export default function SarathiBookingCenterModal({
  booking,
  driverLocation = null,
  onAccept,
  onSkip,
  isAccepting = false,
}: SarathiBookingCenterModalProps) {
  if (!booking) return null;

  const computed = getBookingDistances(booking, driverLocation);
  const pickupKm =
    booking.pickupToDriverKm != null && String(booking.pickupToDriverKm).trim() !== ''
      ? String(booking.pickupToDriverKm)
      : computed.pickupToDriverKm;
  const dropKm =
    booking.pickupToDropKm != null && String(booking.pickupToDropKm).trim() !== ''
      ? String(booking.pickupToDropKm)
      : computed.pickupToDropKm;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Incoming Booking"
      className="fixed inset-0 z-[130] flex items-center justify-center bg-black/55 px-3 py-6"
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

        {/* Distances: Driver -> Pickup & Pickup -> Drop */}
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-center">
            <div className="text-[11px] font-black uppercase tracking-wide text-emerald-800">
              To Pickup
            </div>
            <div className="text-lg font-black leading-tight text-black tabular-nums">
              {pickupKm === '--' ? '--' : `${pickupKm} km`}
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 bg-gray-100 px-3 py-2 text-center">
            <div className="text-[11px] font-black uppercase tracking-wide text-gray-700">
              Trip Distance
            </div>
            <div className="text-lg font-black leading-tight text-black tabular-nums">
              {dropKm === '--' ? '--' : `${dropKm} km`}
            </div>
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
