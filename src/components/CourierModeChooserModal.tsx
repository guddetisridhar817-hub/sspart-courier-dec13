import {useEffect} from 'react';
import {ArrowRight, Clock, Package, X, Zap} from 'lucide-react';
import {calculateCourierFare} from '../constants';
import type {Lang} from '../types';
import {BrandLogo} from './BrandLogo';

interface CourierModeChooserModalProps {
  isOpen: boolean;
  lang: Lang;
  onClose: () => void;
  onSelectInstant: () => void;
  onSelectSameDay: () => void;
}

export function CourierModeChooserModal({
  isOpen,
  lang,
  onClose,
  onSelectInstant,
  onSelectSameDay,
}: CourierModeChooserModalProps) {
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

  const baseFare = calculateCourierFare(3);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="courier-mode-chooser-title"
      onClick={onClose}
      className="fixed inset-0 z-[85] bg-slate-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-[0_28px_72px_-16px_rgba(2,6,23,0.75)] border border-[#FACC15]/30 overflow-hidden animate-[slideUpModal_0.2s_cubic-bezier(0.16,1,0.3,1)]"
      >
        <div className="bg-gradient-to-br from-[#0B1120] via-[#0F172A] to-[#172554] text-white px-5 pt-3 pb-5 sm:py-5 border-b border-[#FACC15]/25">
          <div aria-hidden="true" className="sm:hidden w-10 h-1.5 rounded-full bg-white/25 mx-auto mb-3" />
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <BrandLogo className="w-11 h-11 ring-2 ring-[#FACC15]/85 shadow-md shrink-0" />
              <div className="min-w-0">
                <h2
                  id="courier-mode-chooser-title"
                  className="text-lg font-extrabold tracking-tight text-white truncate"
                >
                  {lang === 'te' ? 'కొరియర్ రకం ఎంచుకోండి' : 'Choose Courier Type'}
                </h2>
                <p className="text-xs text-[#FDE047] mt-0.5">
                  {lang === 'te'
                    ? 'ఇన్‌స్టంట్ లేదా సేమ్ డే డెలివరీని ఎంచుకోండి'
                    : 'Select Instant or Same Day delivery'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={lang === 'te' ? 'మూసివేయండి' : 'Close courier options'}
              className="min-w-[40px] min-h-[40px] rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-3 bg-[#F8FAFC]">
          {/* Option 1: Instant Courier */}
          <button
            type="button"
            onClick={onSelectInstant}
            className="w-full text-left rounded-2xl bg-white border-2 border-slate-900 hover:bg-slate-50 p-4 shadow-sm transition-all flex items-center justify-between gap-3 cursor-pointer tap-spring"
          >
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-slate-950 text-[#FACC15] flex items-center justify-center shrink-0">
                <Zap className="w-6 h-6" strokeWidth={2.3} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-base font-extrabold text-slate-950">
                    {lang === 'te' ? 'ఇన్‌స్టంట్ కొరియర్' : 'Instant Courier'}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-950 text-white text-[10px] font-bold">
                    {lang === 'te' ? 'ఫాస్ట్' : 'EXPRESS'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5 leading-snug">
                  {lang === 'te'
                    ? `తక్షణ పికప్ & డెలివరీ కార్డ్ · ₹${baseFare} (≤3 కి.మీ)`
                    : `Quick fare card & immediate pickup · ₹${baseFare} (≤3 km)`}
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-slate-900 shrink-0" />
          </button>

          {/* Option 2: Same Day Delivery */}
          <button
            type="button"
            onClick={onSelectSameDay}
            className="w-full text-left rounded-2xl bg-white border-2 border-[#2563EB] hover:bg-blue-50/70 p-4 shadow-sm transition-all flex items-center justify-between gap-3 cursor-pointer tap-spring"
          >
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-[#2563EB] text-white flex items-center justify-center shrink-0">
                <Clock className="w-6 h-6" strokeWidth={2.3} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-base font-extrabold text-[#1E3A8A]">
                    {lang === 'te' ? 'సేమ్ డే డెలివరీ' : 'Same Day Delivery'}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-blue-100 text-[#1D4ED8] text-[10px] font-bold inline-flex items-center gap-1">
                    <Package className="w-3 h-3" />
                    {lang === 'te' ? 'S Spot' : 'Map'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5 leading-snug">
                  {lang === 'te'
                    ? `మ్యాప్ రూట్‌తో సేమ్ డే పార్సల్ · ₹${baseFare} (≤3 కి.మీ) + ₹8/కి.మీ`
                    : `S Spot Courier map & route booking · ₹${baseFare} (≤3 km) + ₹8/km`}
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-[#2563EB] shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
}
