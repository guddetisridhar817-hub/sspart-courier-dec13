import React from 'react';

export interface SarathiIncomingBooking {
  id?: string;
  serviceType?: string;
  fare?: number | string | null;
  pickupAddress?: string;
  dropAddress?: string;
}

interface SarathiBookingConfirmSheetProps {
  incomingBooking: SarathiIncomingBooking | null;
  onAccept?: (booking: SarathiIncomingBooking) => void;
  onDecline?: (booking: SarathiIncomingBooking) => void;
  isAccepting?: boolean;
  acceptLabel?: string;
  declineLabel?: string;
}

export default function SarathiBookingConfirmSheet({
  incomingBooking,
  onAccept,
  onDecline,
  isAccepting = false,
  acceptLabel = 'Accept',
  declineLabel = 'Skip',
}: SarathiBookingConfirmSheetProps) {
  if (!incomingBooking) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="Incoming Booking"
      className="fixed inset-x-2 bottom-2 z-[130] max-h-[42vh] rounded-2xl border-2 border-black bg-white p-3 text-black shadow-2xl overflow-y-auto"
    >
      {/* Header: Service + Big Fare */}
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-gray-200">
        <span className="rounded bg-amber-300 px-2 py-0.5 text-sm font-black uppercase text-black truncate">
          {incomingBooking.serviceType || 'Parcel'}
        </span>
        <span className="text-3xl font-black leading-none text-emerald-900 shrink-0 tabular-nums">
          ₹{incomingBooking.fare ?? '--'}
        </span>
      </div>

      {/* Single-line / 2-line Big Addresses */}
      <div className="mt-2 space-y-1.5">
        <div className="rounded-lg bg-gray-50 px-2.5 py-1.5 flex items-baseline gap-1.5 min-w-0">
          <span className="text-[11px] font-black uppercase text-emerald-800 shrink-0">
            Pickup:
          </span>
          <span className="line-clamp-1 text-lg font-extrabold text-black min-w-0">
            {incomingBooking.pickupAddress || '-'}
          </span>
        </div>
        <div className="rounded-lg bg-gray-50 px-2.5 py-1.5 flex items-baseline gap-1.5 min-w-0">
          <span className="text-[11px] font-black uppercase text-rose-800 shrink-0">
            Drop:
          </span>
          <span className="line-clamp-1 text-lg font-extrabold text-black min-w-0">
            {incomingBooking.dropAddress || '-'}
          </span>
        </div>
      </div>

      {/* Big Buttons */}
      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={isAccepting}
          onClick={() => onDecline?.(incomingBooking)}
          className="rounded-xl border-2 border-black bg-white py-2.5 text-xl font-black text-black disabled:opacity-60 cursor-pointer"
        >
          {declineLabel}
        </button>
        <button
          type="button"
          disabled={isAccepting}
          onClick={() => onAccept?.(incomingBooking)}
          className="rounded-xl bg-emerald-800 py-2.5 text-xl font-black text-white disabled:bg-slate-400 cursor-pointer"
        >
          {isAccepting ? '...' : acceptLabel}
        </button>
      </div>
    </div>
  );
}
