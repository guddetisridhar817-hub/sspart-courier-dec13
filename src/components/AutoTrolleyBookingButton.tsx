import React, {useEffect, useRef, useState} from 'react';

export type DeliveryServiceType = 'auto_delivery' | 'big_truck_delivery' | 'bike_delivery';

interface AutoTrolleyBookingButtonProps {
  onSelectService: (serviceType: DeliveryServiceType) => void;
  className?: string;
}

const TrolleyAutoThumb: React.FC = () => (
  <svg viewBox="0 0 48 32" className="h-6 w-9 shrink-0" fill="none" aria-hidden="true">
    {/* Goods Trolley / Cargo Body */}
    <rect
      x="3"
      y="7"
      width="23"
      height="14"
      rx="2.5"
      fill="#FBBF24"
      stroke="#78350F"
      strokeWidth="1.8"
    />
    <path d="M7 12H22M7 16H18" stroke="#92400E" strokeWidth="1.6" strokeLinecap="round" />
    {/* Auto Cabin */}
    <path
      d="M26 10H36L42 16V21H26V10Z"
      fill="#F59E0B"
      stroke="#78350F"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M31 12H35.5L39 16H31V12Z" fill="#FEF3C7" />
    {/* Wheels */}
    <circle cx="13" cy="23" r="4" fill="#1E293B" stroke="#F8FAFC" strokeWidth="1.4" />
    <circle cx="36" cy="23" r="4" fill="#1E293B" stroke="#F8FAFC" strokeWidth="1.4" />
  </svg>
);

const BigTruckThumb: React.FC = () => (
  <svg viewBox="0 0 48 32" className="h-6 w-9 shrink-0" fill="none" aria-hidden="true">
    {/* Heavy Container Body */}
    <rect
      x="2"
      y="5"
      width="27"
      height="16"
      rx="2"
      fill="#10B981"
      stroke="#064E3B"
      strokeWidth="1.8"
    />
    <path d="M7 10H24M7 15H24" stroke="#D1FAE5" strokeWidth="1.5" strokeLinecap="round" />
    {/* Truck Cabin */}
    <path
      d="M29 9H38.5L44 15.5V21H29V9Z"
      fill="#059669"
      stroke="#064E3B"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M32 11.5H37.5L41 15.5H32V11.5Z" fill="#ECFDF5" />
    {/* Heavy Wheels */}
    <circle cx="10" cy="23" r="4" fill="#0F172A" stroke="#F8FAFC" strokeWidth="1.4" />
    <circle cx="22" cy="23" r="4" fill="#0F172A" stroke="#F8FAFC" strokeWidth="1.4" />
    <circle cx="38" cy="23" r="4" fill="#0F172A" stroke="#F8FAFC" strokeWidth="1.4" />
  </svg>
);

const BikeDeliveryThumb: React.FC = () => (
  <svg viewBox="0 0 48 32" className="h-6 w-9 shrink-0" fill="none" aria-hidden="true">
    <rect
      x="6"
      y="8"
      width="14"
      height="10"
      rx="2"
      fill="#F59E0B"
      stroke="#FDE68A"
      strokeWidth="1.4"
    />
    <path
      d="M20 18H31L36 12H40"
      stroke="#E2E8F0"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="14" cy="23" r="4.5" stroke="#38BDF8" strokeWidth="2" />
    <circle cx="37" cy="23" r="4.5" stroke="#38BDF8" strokeWidth="2" />
  </svg>
);

export const AutoTrolleyBookingButton: React.FC<AutoTrolleyBookingButtonProps> = ({
  onSelectService,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const choose = (type: DeliveryServiceType) => {
    setOpen(false);
    onSelectService(type);
  };

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex w-full min-h-[52px] items-center gap-2.5 rounded-2xl border border-amber-300/70 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 px-3.5 py-2.5 text-left text-white shadow-[0_0_20px_rgba(249,115,22,0.45)] transition hover:brightness-105 active:scale-[0.99] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
      >
        <div className="flex h-10 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-950/35 backdrop-blur-sm">
          <TrolleyAutoThumb />
        </div>
        <div className="min-w-0 leading-tight">
          <div className="truncate text-sm font-bold tracking-wide">ఆటో ట్రాలీ బుకింగ్</div>
          <div className="truncate text-[11px] font-medium text-amber-50/95">
            Goods Auto Trolley
          </div>
        </div>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-full sm:w-80 rounded-2xl border border-slate-600/80 bg-slate-900/95 p-2 shadow-2xl backdrop-blur-md space-y-1"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => choose('auto_delivery')}
            className="flex w-full min-h-[52px] items-center gap-3 rounded-xl px-3 py-2.5 text-left text-white transition hover:bg-slate-800 cursor-pointer"
          >
            <div className="flex h-10 w-12 shrink-0 items-center justify-center rounded-lg bg-amber-500/15">
              <TrolleyAutoThumb />
            </div>
            <div className="min-w-0 leading-snug">
              <div className="text-sm font-semibold">గూడ్స్ ఆటో ట్రాలీ బుకింగ్</div>
              <div className="text-[11px] font-bold text-amber-400">
                Goods Auto Trolley Booking
              </div>
              <div className="text-[11px] text-slate-300">ఆటో డెలివరీ • లగేజీ / సరుకులు</div>
            </div>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => choose('big_truck_delivery')}
            className="flex w-full min-h-[52px] items-center gap-3 rounded-xl px-3 py-2.5 text-left text-white transition hover:bg-slate-800 cursor-pointer"
          >
            <div className="flex h-10 w-12 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15">
              <BigTruckThumb />
            </div>
            <div className="min-w-0 leading-snug">
              <div className="text-sm font-semibold">బిగ్ ట్రక్ బుకింగ్</div>
              <div className="text-[11px] font-bold text-amber-400">Big Truck Booking</div>
              <div className="text-[11px] text-slate-300">పెద్ద ట్రక్ డెలివరీ • భారీ సరుకులు</div>
            </div>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => choose('bike_delivery')}
            className="flex w-full min-h-[52px] items-center gap-3 rounded-xl px-3 py-2.5 text-left text-white transition hover:bg-slate-800 cursor-pointer"
          >
            <div className="flex h-10 w-12 shrink-0 items-center justify-center rounded-lg bg-sky-500/15">
              <BikeDeliveryThumb />
            </div>
            <div className="min-w-0 leading-snug">
              <div className="text-sm font-semibold">బైక్ డెలివరీ</div>
              <div className="text-[11px] font-bold text-amber-400">Bike Delivery</div>
              <div className="text-[11px] text-slate-300">పార్సెల్ &amp; కొరియర్ డెలివరీ</div>
            </div>
          </button>
        </div>
      )}
    </div>
  );
};
