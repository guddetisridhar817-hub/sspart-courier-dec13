import React, {useState} from 'react';
import {AutoTrolleyTruckSheet, type TruckBookingKind} from './AutoTrolleyTruckSheet';

export type DeliveryServiceType = 'auto_delivery' | 'big_truck_delivery' | 'bike_delivery';

interface AutoTrolleyBookingButtonProps {
  onSelectService: (serviceType: DeliveryServiceType) => void;
  lang?: 'te' | 'en';
  className?: string;
}

export const AutoTrolleyBookingButton: React.FC<AutoTrolleyBookingButtonProps> = ({
  onSelectService,
  lang = 'en',
  className = '',
}) => {
  const [open, setOpen] = useState(false);

  const handleSelectKind = (kind: TruckBookingKind) => {
    setOpen(false);
    onSelectService(kind === 'auto_trolley' ? 'auto_delivery' : 'big_truck_delivery');
  };

  return (
    <div className={`min-w-0 ${className}`}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="group w-full h-full text-left bento-card bento-card-interactive rounded-2xl p-3.5 sm:p-4 hover:border-emerald-600/50 flex flex-col justify-end gap-1.5 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
      >
        <div className="h-[72px] w-full sm:h-[82px] rounded-xl bg-gradient-to-b from-emerald-50/70 to-white border border-emerald-200/80 overflow-hidden flex items-end justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
          <img
            src="/assets/aistudio/Screenshot_20261220_161320_ChatGPT_e2d9dec5.jpg"
            alt="S Spot Courier Auto Trolley and Truck"
            className="w-full h-full object-contain object-bottom"
          />
        </div>
        <div className="min-w-0">
          <p className="text-[length:var(--font-title)] font-bold text-[#0d2244] leading-snug line-clamp-2 group-hover:text-[#0d5c2d] transition-colors">
            {lang === 'te' ? 'ఆటో ట్రాలీ & ట్రక్' : 'Auto Trolley & Truck'}
          </p>
          <p className="text-[length:var(--font-body)] font-bold text-[#0d5c2d] mt-0.5">
            {lang === 'te' ? 'గూడ్స్ / బిగ్ ట్రక్' : 'Goods & Big Truck'}
          </p>
        </div>
      </button>

      <AutoTrolleyTruckSheet
        open={open}
        onClose={() => setOpen(false)}
        onSelectBooking={handleSelectKind}
      />
    </div>
  );
};
