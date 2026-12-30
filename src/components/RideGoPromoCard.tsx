import React from 'react';

interface RideGoPromoCardProps {
  rideGoUrl?: string;
  onOpenRideGo?: () => void;
  actionLabel?: string;
  className?: string;
}

export const RideGoPromoCard: React.FC<RideGoPromoCardProps> = ({
  rideGoUrl = 'https://play.google.com/store/apps/details?id=com.ridego.passenger',
  onOpenRideGo,
  actionLabel = 'Tap to open app',
  className = '',
}) => {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (onOpenRideGo) {
      e.preventDefault();
      onOpenRideGo();
    }
  };

  return (
    <a
      href={rideGoUrl}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
      className={`mt-4 flex items-center gap-3.5 rounded-2xl border border-amber-200 bg-[#fffbe6] p-4 shadow-sm transition active:scale-[0.99] min-w-0 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${className}`}
    >
      {/* RideGo Logo Badge */}
      <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-xl border border-amber-300 bg-white shadow-xs">
        <span className="text-sm font-extrabold tracking-tight text-slate-800">
          Ride<span className="text-[#e11d48]">Go</span>
        </span>
      </div>

      {/* Text Info */}
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-bold leading-snug text-slate-900">
          Instant Spot Delivery
        </p>
        <p className="text-[15px] font-bold leading-snug text-slate-900">
          &amp; RideGo Mobility
        </p>
        <p className="mt-0.5 text-xs font-semibold text-amber-600 flex items-center gap-1">
          {actionLabel} <span className="text-[10px]">↗</span>
        </p>
      </div>
    </a>
  );
};
