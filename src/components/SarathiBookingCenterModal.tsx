import React from 'react';

export interface SarathiCenterBooking {
  id?: string;
  serviceType?: string;
  fare?: number | string | null;
  pickupAddress?: string;
  dropAddress?: string;
}

interface SarathiBookingCenterModalProps {
  booking: SarathiCenterBooking | null;
  onAccept?: (booking: SarathiCenterBooking) => void;
  onSkip?: (booking: SarathiCenterBooking) => void;
  isAccepting?: boolean;
}

export default function SarathiBookingCenterModal({
  booking,
  onAccept,
  onSkip,
  isAccepting = false,
}: SarathiBookingCenterModalProps) {
  if (!booking) return null;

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
