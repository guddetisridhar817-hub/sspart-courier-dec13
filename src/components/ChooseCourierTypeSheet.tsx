import React, {useEffect} from 'react';
import {BRAND_LOGO_URL} from '../constants';
import type {Lang} from '../types';

export type CourierBookingMode = 'instant' | 'same_day';

interface ChooseCourierTypeSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (mode: CourierBookingMode) => void;
  brandLogoUrl?: string;
  lang?: Lang;
}

export const ChooseCourierTypeSheet: React.FC<ChooseCourierTypeSheetProps> = ({
  isOpen,
  onClose,
  onSelect,
  brandLogoUrl = BRAND_LOGO_URL,
  lang = 'en',
}) => {
  useEffect(() => {
    if (!isOpen) return;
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
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isTe = lang === 'te';

  return (
    <div
      className="fixed inset-0 z-[85] flex items-end justify-center bg-black/60 backdrop-blur-[1px] overflow-x-clip"
      role="dialog"
      aria-modal="true"
      aria-label={isTe ? 'పార్సెల్ డెలివరీ రకం ఎంచుకోండి' : 'Choose Parcel Delivery Type'}
      data-flow="parcel-delivery"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md min-w-0 rounded-t-3xl bg-white overflow-hidden shadow-2xl max-h-[88vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Dark Navy Header */}
        <div className="bg-[#0B1938] px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={brandLogoUrl}
              alt="MitroSpot"
              className="w-12 h-12 rounded-full object-cover border-2 border-amber-400 shrink-0 bg-white"
            />
            <div className="min-w-0">
              <h2 className="text-white text-xl font-bold leading-tight break-words">
                {isTe ? 'పార్సెల్ డెలివరీ రకం ఎంచుకోండి' : 'Choose Parcel Delivery Type'}
              </h2>
              <p className="text-amber-300 text-sm font-medium mt-0.5 break-words">
                {isTe
                  ? 'ఇన్‌స్టంట్ లేదా సేమ్ డే పార్సెల్ డెలివరీని ఎంచుకోండి'
                  : 'Select Instant or Same Day parcel delivery'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isTe ? 'మూసివేయండి' : 'Close'}
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center text-lg font-semibold shrink-0 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Options Body */}
        <div className="p-4 space-y-3.5 overflow-y-auto overflow-x-clip">
          {/* Option 1: Instant */}
          <button
            type="button"
            onClick={() => onSelect('instant')}
            className="w-full text-left rounded-2xl border-2 border-slate-900 bg-white hover:bg-slate-50 active:scale-[0.99] transition p-4 flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <div className="w-14 h-14 rounded-2xl bg-[#070B14] flex items-center justify-center shrink-0">
                <span className="text-amber-400 text-2xl leading-none" aria-hidden="true">
                  ⚡
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-slate-950 text-lg font-extrabold leading-tight">
                    {isTe ? 'ఇన్‌స్టంట్' : 'Instant'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#070B14] text-white text-xs font-bold tracking-wide uppercase">
                    {isTe ? 'ఫాస్ట్' : 'EXPRESS'}
                  </span>
                </div>
                <p className="text-slate-700 text-base font-medium mt-1 leading-snug break-words">
                  {isTe
                    ? 'త్వరిత పికప్ & ఫేర్ కార్డ్'
                    : 'Quick pickup & fare card'}
                </p>
              </div>
            </div>
            <span className="text-slate-900 text-2xl font-bold shrink-0" aria-hidden="true">
              →
            </span>
          </button>

          {/* Option 2: Same Day Delivery */}
          <button
            type="button"
            onClick={() => onSelect('same_day')}
            className="w-full text-left rounded-2xl border-2 border-blue-500 bg-white hover:bg-blue-50/40 active:scale-[0.99] transition p-4 flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <div className="w-14 h-14 rounded-2xl bg-[#2563EB] flex items-center justify-center shrink-0">
                <span className="text-white text-2xl leading-none" aria-hidden="true">
                  🕒
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-slate-950 text-lg font-extrabold leading-tight">
                    {isTe ? 'సేమ్ డే డెలివరీ' : 'Same Day Delivery'}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-600 text-xs font-semibold">
                    <span aria-hidden="true">📦</span>
                    {isTe ? 'మ్యాప్' : 'Map'}
                  </span>
                </div>
                <p className="text-slate-700 text-base font-medium mt-1 leading-snug break-words">
                  {isTe ? 'మ్యాప్ & రూట్ బుకింగ్' : 'Map & route booking'}
                </p>
              </div>
            </div>
            <span className="text-blue-600 text-2xl font-bold shrink-0" aria-hidden="true">
              →
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
