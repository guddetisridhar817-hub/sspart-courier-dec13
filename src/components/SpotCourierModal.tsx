import {useEffect} from 'react';
import {X} from 'lucide-react';
import type {Coord, CourierMode, Lang} from '../types';
import {getActiveDeliveryRateItem, useLiveCourierRates} from '../utils/captainRecharge';
import {BrandLogo} from './BrandLogo';
import {SpotCourierMapSection} from './SpotCourierMapSection';

interface SpotCourierModalProps {
  isOpen: boolean;
  lang: Lang;
  initialCourierMode?: CourierMode;
  initialPickupLabel?: string;
  initialDropLabel?: string;
  initialPickupCoord?: Coord;
  initialDropCoord?: Coord;
  onClose: () => void;
  onNotify?: (message: string) => void;
  onBookCourierRoute: (route: {
    pickupLabel: string;
    dropLabel: string;
    pickupCoord: Coord;
    dropCoord: Coord;
    distanceKm: number;
    durationMins: number | null;
    fareInr: number;
    courierMode: CourierMode;
  }) => void;
}

export function SpotCourierModal({
  isOpen,
  lang,
  initialCourierMode = 'SpotDelivery',
  initialPickupLabel,
  initialDropLabel,
  initialPickupCoord,
  initialDropCoord,
  onClose,
  onNotify,
  onBookCourierRoute,
}: SpotCourierModalProps) {
  const {rates: liveCourierRates} = useLiveCourierRates();
  const activeRate = getActiveDeliveryRateItem(liveCourierRates, initialCourierMode);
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        lang === 'te' ? 'S Spot Courier · ఇన్‌స్టంట్ స్పాట్ డెలివరీ' : 'S Spot Courier · Instant Spot Delivery'
      }
      onClick={onClose}
      className="fixed inset-0 z-[75] bg-slate-950/65 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-5xl bg-[#F8FAFC] rounded-t-3xl sm:rounded-3xl shadow-[0_30px_80px_-15px_rgba(15,23,42,0.55)] border border-slate-200/80 max-h-[94vh] sm:max-h-[90vh] flex flex-col overflow-hidden animate-[slideUpModal_0.22s_cubic-bezier(0.16,1,0.3,1)]"
      >
        <div className="bg-gradient-to-br from-[#0B1120] via-[#0F172A] to-[#172554] text-white px-4 sm:px-6 pt-3 pb-4 sm:py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo className="w-11 h-11 p-0.5 shadow-[0_8px_18px_-4px_rgba(37,99,235,0.65)]" />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-white truncate">
                {initialCourierMode === 'SameDayDelivery'
                  ? lang === 'te'
                    ? 'S Spot Courier · సేమ్ డే డెలివరీ'
                    : 'S Spot Courier · Same Day Delivery'
                  : lang === 'te'
                    ? 'S Spot Courier · ఇన్‌స్టంట్ స్పాట్ డెలివరీ'
                    : 'S Spot Courier - sspartcourier.online'}
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5 truncate">
                {lang === 'te'
                  ? `sspartcourier.online · ₹${activeRate.baseFareInr} (≤${activeRate.baseKm} కి.మీ) + ₹${activeRate.perKmInr}/అదనపు కి.మీ`
                  : `Instant Spot Delivery · ₹${activeRate.baseFareInr} up to ${activeRate.baseKm} km + ₹${activeRate.perKmInr}/extra km`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close S Spot Courier"
            className="min-w-[44px] min-h-[44px] rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer tap-spring"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5">
          <SpotCourierMapSection
            lang={lang}
            initialCourierMode={initialCourierMode}
            initialPickupLabel={initialPickupLabel}
            initialDropLabel={initialDropLabel}
            initialPickupCoord={initialPickupCoord}
            initialDropCoord={initialDropCoord}
            onNotify={onNotify}
            onBookCourierRoute={onBookCourierRoute}
          />
        </div>
      </div>
    </div>
  );
}
