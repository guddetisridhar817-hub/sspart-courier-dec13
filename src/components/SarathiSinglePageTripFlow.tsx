import {useEffect, useState, type ChangeEvent} from 'react';
import {BLOCKED_STATUSES} from '../utils/cancelSarathiBooking';

const CANCEL_REASONS = [
  'Customer not responding',
  'Wrong pickup pin / traffic block',
  'Vehicle / parcel issue',
  'Customer requested cancel',
] as const;

export type SarathiTripStage = 'PICKUP' | 'REACHED_OTP' | 'DROP';

export interface SarathiTripBooking {
  id: string;
  pickupAddress: string;
  dropAddress: string;
  customerPhone?: string;
  otp?: string | number;
  status?: string;
  initialStage?: SarathiTripStage;
}

interface SarathiSinglePageTripFlowProps {
  booking: SarathiTripBooking | null;
  dismissedIds?: Set<string>;
  onNotifyReached?: (booking: SarathiTripBooking) => void;
  onVerifyOtp?: (enteredOtp: string, booking: SarathiTripBooking) => boolean;
  onCompleteDrop?: (booking: SarathiTripBooking) => void;
  onCancelBooking?: (booking: SarathiTripBooking, reason: string) => void;
}

export default function SarathiSinglePageTripFlow({
  booking,
  dismissedIds,
  onNotifyReached,
  onVerifyOtp,
  onCompleteDrop,
  onCancelBooking,
}: SarathiSinglePageTripFlowProps) {
  const [stage, setStage] = useState<SarathiTripStage>(
    booking?.initialStage ?? 'PICKUP'
  );
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [showCancelBox, setShowCancelBox] = useState(false);
  const [cancelReason, setCancelReason] = useState<string>(CANCEL_REASONS[0]);
  const [statusNote, setStatusNote] = useState('');

  useEffect(() => {
    setStage(booking?.initialStage ?? 'PICKUP');
    setOtp('');
    setOtpError('');
    setShowCancelBox(false);
    setStatusNote('');
  }, [booking?.id, booking?.initialStage]);

  // Guard: never render idle Pickup/Drop cards or blocked/dismissed bookings
  if (!booking?.id) return null;
  if (dismissedIds?.has(booking.id)) return null;
  const normalizedStatus = String(booking.status || 'accepted').toLowerCase();
  if (BLOCKED_STATUSES.has(normalizedStatus)) return null;

  const canCancel =
    (normalizedStatus === 'accepted' || normalizedStatus === 'reached_pickup') &&
    stage !== 'DROP';

  const cleanPhone = (booking.customerPhone || '').replace(/\D/g, '').slice(-10);
  const whatsappText = encodeURIComponent(
    `MitroSpot / RideGo Sarathi: మీ పికప్ లొకేషన్ వద్దకు చేరుకున్నాను (${booking.pickupAddress}). దయచేసి OTP చెప్పండి.`
  );
  const whatsappHref = cleanPhone
    ? `https://wa.me/91${cleanPhone}?text=${whatsappText}`
    : undefined;

  const handleInformCustomerClick = () => {
    setStatusNote('కస్టమర్‌కు రీచ్ మెసేజ్ ఫార్వర్డ్ చేయబడింది.');
    onNotifyReached?.(booking);
  };

  const handleOtpChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 4);
    setOtp(value);
    setOtpError('');
    if (value.length === 4) {
      const expectedOtp = String(booking.otp ?? '').trim();
      const isValid = onVerifyOtp
        ? onVerifyOtp(value, booking)
        : Boolean(expectedOtp && value === expectedOtp);
      if (isValid) {
        setStage('DROP');
        setStatusNote('OTP వెరిఫై అయింది. ఇప్పుడు Drop లొకేషన్‌కు వెళ్లండి.');
      } else {
        setOtpError('తప్పు OTP. కస్టమర్ చెప్పిన 4 అంకెల OTP చెక్ చేయండి.');
      }
    }
  };

  const handleConfirmCancel = () => {
    onCancelBooking?.(booking, cancelReason);
    setShowCancelBox(false);
    setOtp('');
    setStage('PICKUP');
  };

  return (
    <div className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-40 bg-white rounded-t-3xl border-t-2 border-slate-900 p-4 shadow-2xl max-h-[72dvh] overflow-y-auto">
      {/* Top Row: Stage + Guarded Same-Page Cancel Trigger */}
      <div className="flex items-center justify-between gap-2">
        <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-300 text-slate-950">
          {stage === 'PICKUP' && 'Stage 1: Pickup'}
          {stage === 'REACHED_OTP' && 'Stage 2: Reached & OTP'}
          {stage === 'DROP' && 'Stage 3: Drop Location'}
        </span>
        {canCancel && (
          <button
            type="button"
            onClick={() => setShowCancelBox((prev) => !prev)}
            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-red-50 text-red-700 border border-red-200 cursor-pointer"
          >
            Cancel Booking
          </button>
        )}
      </div>

      {/* Same-Page Inline Cancel Panel (కొత్త పేజీ ఓపెన్ కాదు) */}
      {canCancel && showCancelBox && (
        <div className="mt-3 p-3 rounded-2xl bg-red-50 border border-red-200 space-y-2.5">
          <div className="text-sm font-bold text-red-900">
            ఈ బుకింగ్ క్యాన్సల్ చేయాలా? (ఇదే పేజీలో)
          </div>
          <select
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            className="w-full rounded-xl border border-red-300 bg-white px-3 py-2 text-sm text-slate-900"
          >
            {CANCEL_REASONS.map((reason) => (
              <option key={reason} value={reason}>
                {reason}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleConfirmCancel}
              className="flex-1 py-2.5 rounded-xl bg-red-600 text-white text-sm font-bold cursor-pointer"
            >
              Confirm Cancel
            </button>
            <button
              type="button"
              onClick={() => setShowCancelBox(false)}
              className="px-4 py-2.5 rounded-xl bg-white text-slate-800 border border-slate-300 text-sm font-semibold cursor-pointer"
            >
              Keep Trip
            </button>
          </div>
        </div>
      )}

      {/* STAGE 1: PICKUP */}
      {stage === 'PICKUP' && (
        <div className="mt-3 space-y-3">
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-bold text-emerald-700">PICKUP LOCATION</div>
            <div className="text-base font-extrabold text-slate-950 mt-0.5 break-words">
              {booking.pickupAddress}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setStage('REACHED_OTP')}
            className="w-full py-3.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-base font-bold cursor-pointer tap-spring"
          >
            Reached Pickup Location
          </button>
        </div>
      )}

      {/* STAGE 2: REACHED -> INFORM CUSTOMER + BIG OTP */}
      {stage === 'REACHED_OTP' && (
        <div className="mt-3 space-y-3">
          <div className="flex flex-wrap gap-2">
            {whatsappHref ? (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleInformCustomerClick}
                className="flex-1 py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold text-center cursor-pointer"
              >
                Inform Customer (Forward Msg)
              </a>
            ) : (
              <button
                type="button"
                onClick={handleInformCustomerClick}
                className="flex-1 py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold cursor-pointer"
              >
                Inform Customer (Forward Msg)
              </button>
            )}
          </div>
          {statusNote && (
            <div className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-3 py-2 rounded-lg">
              {statusNote}
            </div>
          )}
          <div className="p-3 rounded-2xl bg-amber-50 border border-amber-300 text-center">
            <label
              htmlFor="sarathi-stage-otp-input"
              className="block text-sm font-extrabold text-slate-900 mb-2"
            >
              Enter Customer OTP
            </label>
            <input
              id="sarathi-stage-otp-input"
              type="tel"
              inputMode="numeric"
              maxLength={4}
              value={otp}
              onChange={handleOtpChange}
              placeholder="• • • •"
              className="w-full text-center text-4xl font-black tracking-[0.45em] py-3 rounded-xl border-2 border-slate-900 bg-white text-slate-950"
            />
            {otpError && (
              <div className="mt-2 text-xs font-bold text-red-700">{otpError}</div>
            )}
          </div>
        </div>
      )}

      {/* STAGE 3: AUTO DROP LOCATION */}
      {stage === 'DROP' && (
        <div className="mt-3 space-y-3">
          {statusNote && (
            <div className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-3 py-2 rounded-lg">
              {statusNote}
            </div>
          )}
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-bold text-rose-700">DROP LOCATION</div>
            <div className="text-base font-extrabold text-slate-950 mt-0.5 break-words">
              {booking.dropAddress}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onCompleteDrop?.(booking)}
            className="w-full py-3.5 rounded-xl bg-slate-950 hover:bg-slate-900 text-amber-300 text-base font-bold cursor-pointer tap-spring"
          >
            Complete Delivery / Drop
          </button>
        </div>
      )}
    </div>
  );
}
