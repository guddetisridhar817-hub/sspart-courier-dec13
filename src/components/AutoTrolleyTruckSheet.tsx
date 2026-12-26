import React, {useEffect} from 'react';
import {createPortal} from 'react-dom';

export type TruckBookingKind = 'auto_trolley' | 'big_truck';

interface AutoTrolleyTruckSheetProps {
  open: boolean;
  onClose: () => void;
  onSelectBooking: (kind: TruckBookingKind) => void;
}

const TrolleyAutoIcon: React.FC = () => (
  <svg viewBox="0 0 48 32" className="h-6 w-8 shrink-0" fill="none" aria-hidden="true">
    <rect x="3" y="7" width="23" height="14" rx="2.5" fill="#FDE68A" stroke="#78350F" strokeWidth="1.8" />
    <path d="M7 12H22M7 16H18" stroke="#92400E" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M26 10H36L42 16V21H26V10Z" fill="#FEF3C7" stroke="#78350F" strokeWidth="1.8" strokeLinejoin="round" />
    <circle cx="13" cy="23" r="4" fill="#1E293B" stroke="#F8FAFC" strokeWidth="1.4" />
    <circle cx="36" cy="23" r="4" fill="#1E293B" stroke="#F8FAFC" strokeWidth="1.4" />
  </svg>
);

const BigTruckIcon: React.FC = () => (
  <svg viewBox="0 0 48 32" className="h-6 w-8 shrink-0" fill="none" aria-hidden="true">
    <rect x="2" y="5" width="27" height="16" rx="2" fill="#D1FAE5" stroke="#064E3B" strokeWidth="1.8" />
    <path d="M7 10H24M7 15H24" stroke="#059669" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M29 9H38.5L44 15.5V21H29V9Z" fill="#ECFDF5" stroke="#064E3B" strokeWidth="1.8" strokeLinejoin="round" />
    <circle cx="10" cy="23" r="4" fill="#0F172A" stroke="#F8FAFC" strokeWidth="1.4" />
    <circle cx="22" cy="23" r="4" fill="#0F172A" stroke="#F8FAFC" strokeWidth="1.4" />
    <circle cx="38" cy="23" r="4" fill="#0F172A" stroke="#F8FAFC" strokeWidth="1.4" />
  </svg>
);

export const AutoTrolleyTruckSheet: React.FC<AutoTrolleyTruckSheetProps> = ({
  open,
  onClose,
  onSelectBooking,
}) => {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auto-trolley-sheet-title"
      className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-black/55 p-3 pb-[max(1rem,env(safe-area-inset-bottom))] overflow-x-clip"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md min-w-0 max-h-[85vh] overflow-y-auto overflow-x-clip rounded-3xl border border-emerald-500/30 bg-[#18221d] p-4 text-white shadow-2xl box-border"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div className="min-w-0">
            <h3 id="auto-trolley-sheet-title" className="truncate text-lg font-bold text-amber-300 leading-snug">
              All Telangana &amp; Andhra Pradesh
            </h3>
            <p className="text-sm font-medium text-white/80">
              మీకు కావాల్సిన వాహనం ఎంచుకోండి
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close vehicle selection"
            className="shrink-0 min-w-[40px] min-h-[40px] rounded-xl bg-white/10 hover:bg-white/20 px-2.5 py-1 text-base font-bold text-white cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="mt-3 space-y-2.5">
          <button
            type="button"
            onClick={() => onSelectBooking('auto_trolley')}
            className="flex w-full min-w-0 items-start gap-3 rounded-2xl border border-amber-400/30 bg-[#2b2114] hover:bg-[#3a2c1a] p-3 text-left active:scale-[0.99] transition cursor-pointer"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-slate-950">
              <TrolleyAutoIcon />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-base font-bold text-amber-200 break-words leading-snug">
                గూడ్స్ ఆటో ట్రాలీ
              </div>
              <div className="text-sm font-semibold text-white/95 break-words">
                Goods Auto Trolley
              </div>
              <div className="mt-0.5 text-sm font-medium text-white/80 break-words">
                ఆటో డెలివరీ • లగేజ్ &amp; షిఫ్టింగ్
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectBooking('big_truck')}
            className="flex w-full min-w-0 items-start gap-3 rounded-2xl border border-emerald-400/30 bg-[#142920] hover:bg-[#1b3a2c] p-3 text-left active:scale-[0.99] transition cursor-pointer"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <BigTruckIcon />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-base font-bold text-emerald-200 break-words leading-snug">
                బిగ్ ట్రక్ బుకింగ్
              </div>
              <div className="text-sm font-semibold text-white/95 break-words">
                Big Truck Booking
              </div>
              <div className="mt-0.5 text-sm font-medium text-white/80 break-words">
                పెద్ద ట్రక్ డెలివరీ • భారీ లోడ్లు
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
