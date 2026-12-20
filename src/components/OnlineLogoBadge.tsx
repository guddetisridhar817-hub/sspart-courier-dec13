import {BRAND_LOGO_URL} from '../constants';

export interface OnlineLogoBadgeProps {
  isOnline: boolean;
  logoSrc?: string;
}

export function OnlineLogoBadge({
  isOnline,
  logoSrc = BRAND_LOGO_URL,
}: OnlineLogoBadgeProps) {
  if (!isOnline) return null;

  return (
    <div
      aria-label="Online Live"
      className="pointer-events-none fixed top-3 right-3 z-50"
    >
      <div className="relative h-14 w-14">
        <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/35" />
        <img
          src={logoSrc}
          alt="S Spot Courier Live"
          referrerPolicy="no-referrer"
          className="relative h-14 w-14 rounded-full bg-white object-cover ring-2 ring-emerald-400 shadow-xl"
        />
        <span className="absolute top-0.5 right-0.5 h-3.5 w-3.5 rounded-full bg-emerald-400 ring-2 ring-[#08131d]" />
      </div>
    </div>
  );
}
