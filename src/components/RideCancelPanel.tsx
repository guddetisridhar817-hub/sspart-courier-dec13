import {useState, type FormEvent} from 'react';
import {AlertCircle, X, XCircle} from 'lucide-react';
import type {Lang} from '../types';

export type CancelActorRole = 'customer' | 'rider';

interface ReasonOption {
  value: string;
  labelTe: string;
  labelEn: string;
}

export const CUSTOMER_CANCEL_REASONS: readonly ReasonOption[] = [
  {
    value: 'ప్లాన్ మారింది (Change of plans)',
    labelTe: 'ప్లాన్ మారింది',
    labelEn: 'Change of plans',
  },
  {
    value: 'రైడర్ రావడానికి ఆలస్యం అవుతోంది (Rider taking too long)',
    labelTe: 'రైడర్ రావడానికి ఆలస్యం అవుతోంది',
    labelEn: 'Rider taking too long',
  },
  {
    value: 'తప్పు పికప్/డ్రాప్ లొకేషన్ పెట్టాను (Wrong pickup or drop location)',
    labelTe: 'తప్పు పికప్ / డ్రాప్ లొకేషన్ పెట్టాను',
    labelEn: 'Wrong pickup or drop location',
  },
  {
    value: 'వేరే వాహనంలో వెళ్తున్నాను (Booked another transport)',
    labelTe: 'వేరే వాహనంలో వెళ్తున్నాను',
    labelEn: 'Booked another transport',
  },
];

export const RIDER_CANCEL_REASONS: readonly ReasonOption[] = [
  {
    value: 'కస్టమర్ పికప్ వద్ద లేరు (Customer not at pickup)',
    labelTe: 'కస్టమర్ పికప్ వద్ద లేరు',
    labelEn: 'Customer not at pickup',
  },
  {
    value: 'కస్టమర్ ఫోన్ కలవడం లేదు (Customer unreachable)',
    labelTe: 'కస్టమర్ ఫోన్ కలవడం లేదు',
    labelEn: 'Customer unreachable',
  },
  {
    value: 'బైక్ సమస్య / ఫ్యూయల్ లేదా చార్జింగ్ (Bike or EV issue)',
    labelTe: 'బైక్ సమస్య / ఫ్యూయల్ లేదా చార్జింగ్',
    labelEn: 'Bike or EV issue',
  },
  {
    value: 'ట్రాఫిక్ లేదా రోడ్ బ్లాక్ (Heavy traffic / road block)',
    labelTe: 'ట్రాఫిక్ లేదా రోడ్ బ్లాక్',
    labelEn: 'Heavy traffic / road block',
  },
];

const CANCEL_LOGS_STORAGE_KEY = 'spotRideCancelLogs';

function persistCancelLog(entry: {
  bookingId?: string;
  trackingId?: string;
  cancelledBy: 'CUSTOMER' | 'RIDER';
  reason: string;
}) {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(CANCEL_LOGS_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown[]) : [];
    const list = Array.isArray(parsed) ? parsed : [];
    list.unshift({
      ...entry,
      cancelledAt: new Date().toLocaleString('te-IN'),
      timestampMs: Date.now(),
    });
    window.localStorage.setItem(CANCEL_LOGS_STORAGE_KEY, JSON.stringify(list.slice(0, 50)));
  } catch {
    // Ignore storage errors
  }
}

interface RideCancelPanelProps {
  lang: Lang;
  defaultRole: CancelActorRole;
  allowRoleToggle?: boolean;
  bookingLabel?: string;
  bookingId?: string;
  trackingId?: string;
  isSubmitting?: boolean;
  onConfirmCancel: (payload: {
    cancelledBy: CancelActorRole;
    reason: string;
  }) => Promise<void> | void;
  onClose?: () => void;
}

export function RideCancelPanel({
  lang,
  defaultRole,
  allowRoleToggle = false,
  bookingLabel,
  bookingId,
  trackingId,
  isSubmitting = false,
  onConfirmCancel,
  onClose,
}: RideCancelPanelProps) {
  const [role, setRole] = useState<CancelActorRole>(defaultRole);
  const [selectedReason, setSelectedReason] = useState('');
  const [extraNote, setExtraNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const reasons = role === 'customer' ? CUSTOMER_CANCEL_REASONS : RIDER_CANCEL_REASONS;

  const handleRoleSwitch = (nextRole: CancelActorRole) => {
    setRole(nextRole);
    setSelectedReason('');
    setErrorMsg('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedNote = extraNote.trim();
    if (!selectedReason && !trimmedNote) {
      setErrorMsg(
        lang === 'te'
          ? 'దయచేసి క్యాన్సల్ చేయడానికి ఒక కారణం ఎంచుకోండి.'
          : 'Please select or enter a reason to cancel.'
      );
      return;
    }
    const finalReason =
      selectedReason && trimmedNote
        ? `${selectedReason} - ${trimmedNote}`
        : selectedReason || trimmedNote;

    setErrorMsg('');
    persistCancelLog({
      bookingId,
      trackingId,
      cancelledBy: role === 'customer' ? 'CUSTOMER' : 'RIDER',
      reason: finalReason,
    });

    await onConfirmCancel({
      cancelledBy: role,
      reason: finalReason,
    });
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="rounded-2xl bg-white border border-slate-300 p-4 text-slate-900 shadow-sm space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
            <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="truncate">
              {lang === 'te'
                ? 'రైడ్ క్యాన్సల్ ఆప్షన్ (Customer & Rider)'
                : 'Cancel Ride (Customer & Rider)'}
            </span>
          </h4>
          {bookingLabel && (
            <p className="text-[11px] font-mono font-semibold text-slate-500 mt-0.5 truncate">
              {bookingLabel}
            </p>
          )}
        </div>
        {onClose && (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label={lang === 'te' ? 'మూసివేయండి' : 'Close'}
            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {allowRoleToggle ? (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleRoleSwitch('customer')}
            className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-extrabold cursor-pointer transition-colors ${
              role === 'customer'
                ? 'border-[#2563EB] bg-blue-50 text-[#1D4ED8]'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {lang === 'te' ? 'కస్టమర్ క్యాన్సల్' : 'Customer Cancel'}
          </button>
          <button
            type="button"
            onClick={() => handleRoleSwitch('rider')}
            className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-extrabold cursor-pointer transition-colors ${
              role === 'rider'
                ? 'border-rose-600 bg-rose-50 text-rose-700'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {lang === 'te' ? 'రైడర్ క్యాన్సల్' : 'Rider Cancel'}
          </button>
        </div>
      ) : (
        <p className="text-xs font-bold text-slate-700">
          {role === 'customer'
            ? lang === 'te'
              ? 'కస్టమర్ క్యాన్సల్ కారణాలు ఎంచుకోండి:'
              : 'Select Customer Cancellation Reason:'
            : lang === 'te'
              ? 'రైడర్ క్యాన్సల్ కారణాలు ఎంచుకోండి:'
              : 'Select Rider Cancellation Reason:'}
        </p>
      )}

      {allowRoleToggle && (
        <p className="text-xs font-bold text-slate-700">
          {role === 'customer'
            ? lang === 'te'
              ? 'కస్టమర్ క్యాన్సల్ కారణాలు ఎంచుకోండి:'
              : 'Select Customer Cancellation Reason:'
            : lang === 'te'
              ? 'రైడర్ క్యాన్సల్ కారణాలు ఎంచుకోండి:'
              : 'Select Rider Cancellation Reason:'}
        </p>
      )}

      <div className="space-y-1.5">
        {reasons.map((item) => {
          const checked = selectedReason === item.value;
          return (
            <label
              key={item.value}
              className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                checked
                  ? 'border-rose-400 bg-rose-50/70 text-slate-900 font-bold'
                  : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100/80'
              }`}
            >
              <input
                type="radio"
                name={`spotCancelReason-${bookingId || role}`}
                value={item.value}
                checked={checked}
                onChange={() => {
                  setSelectedReason(item.value);
                  if (errorMsg) setErrorMsg('');
                }}
                className="w-4 h-4 accent-rose-600 shrink-0"
              />
              <span>{lang === 'te' ? item.labelTe : `${item.labelEn} (${item.labelTe})`}</span>
            </label>
          );
        })}
      </div>

      <input
        type="text"
        maxLength={200}
        value={extraNote}
        onChange={(e) => {
          setExtraNote(e.target.value);
          if (errorMsg) setErrorMsg('');
        }}
        placeholder={
          lang === 'te'
            ? 'ఇతర కారణం ఉంటే ఇక్కడ రాయండి (ఐచ్ఛికం)'
            : 'Other reason (Optional)'
        }
        className="w-full h-11 px-3 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
      />

      {errorMsg && (
        <p
          role="alert"
          className="flex items-center gap-1.5 text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{errorMsg}</span>
        </p>
      )}

      <div className="flex items-center gap-2 pt-0.5">
        {onClose && (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
          >
            {lang === 'te' ? 'వద్దు' : 'Keep Ride'}
          </button>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-slate-400 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer tap-spring"
        >
          <XCircle className="w-4 h-4 shrink-0" />
          <span>
            {isSubmitting
              ? lang === 'te'
                ? 'క్యాన్సల్ అవుతోంది...'
                : 'Cancelling...'
              : lang === 'te'
                ? 'రైడ్ క్యాన్సల్ చేయండి'
                : 'Cancel Ride'}
          </span>
        </button>
      </div>
    </form>
  );
}
