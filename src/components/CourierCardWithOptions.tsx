import React, {useState} from 'react';
import {Package} from 'lucide-react';

export type CourierMode = 'domestic' | 'international';

export const DEFAULT_COURIER_CARD_IMAGE_URL =
  '/assets/aistudio/file_00000000bc988211a70b1309333298b1_3fc2ab53.png';

interface CourierCardWithOptionsProps {
  imageUrl?: string;
  onOpenBookingPage: (mode: CourierMode) => void;
}

export const CourierCardWithOptions: React.FC<CourierCardWithOptionsProps> = ({
  imageUrl = DEFAULT_COURIER_CARD_IMAGE_URL,
  onOpenBookingPage,
}) => {
  const [showOptions, setShowOptions] = useState(false);
  const [imgError, setImgError] = useState(false);

  const handleSelectMode = (mode: CourierMode) => {
    setShowOptions(false);
    onOpenBookingPage(mode);
  };

  return (
    <div className="w-full max-w-full min-w-0 overflow-x-clip rounded-3xl bg-[#e8f6ec] p-3">
      {/* Rates లేని Clean Card */}
      <button
        type="button"
        onClick={() => setShowOptions((prev) => !prev)}
        aria-expanded={showOptions}
        className="w-full rounded-3xl bg-white p-4 text-left shadow-md border border-emerald-900/10 active:scale-[0.99] transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
      >
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[#f8fafc] flex items-center justify-center">
          {imgError ? (
            <div className="h-44 w-full flex flex-col items-center justify-center gap-2 text-emerald-700 bg-emerald-50/70">
              <Package className="w-12 h-12" strokeWidth={2} />
              <span className="text-base font-bold text-slate-700">Courier, Parcel &amp; Delivery</span>
            </div>
          ) : (
            <img
              src={imageUrl}
              alt="Courier, Parcel & Delivery"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-44 w-full object-contain"
            />
          )}
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 min-w-0">
          <h3 className="text-base font-bold leading-snug text-slate-900 min-w-0">
            Courier, Parcel &amp; Delivery
          </h3>
          <span className="shrink-0 rounded-full bg-emerald-100 px-3.5 py-1.5 text-sm font-semibold text-emerald-800">
            {showOptions ? 'Hide' : 'Select'}
          </span>
        </div>
      </button>

      {/* Domestic & International Options */}
      {showOptions && (
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => handleSelectMode('domestic')}
            className="flex flex-col items-start rounded-2xl border-2 border-emerald-600 bg-white p-3.5 text-left shadow-sm hover:bg-emerald-50 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <span className="text-base font-bold text-emerald-900">
              Domestic Courier
            </span>
            <span className="text-sm font-medium text-emerald-700 mt-0.5">
              డొమెస్టిక్ కొరియర్
            </span>
            <span className="mt-2.5 inline-block rounded-xl bg-emerald-600 px-3.5 py-2 text-base font-bold text-white">
              Book Domestic →
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectMode('international')}
            className="flex flex-col items-start rounded-2xl border-2 border-amber-500 bg-white p-3.5 text-left shadow-sm hover:bg-amber-50 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <span className="text-base font-bold text-slate-900">
              International Courier
            </span>
            <span className="text-sm font-medium text-amber-800 mt-0.5">
              ఇంటర్నేషనల్ కొరియర్
            </span>
            <span className="mt-2.5 inline-block rounded-xl bg-amber-600 px-3.5 py-2 text-base font-bold text-white">
              Book International →
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
