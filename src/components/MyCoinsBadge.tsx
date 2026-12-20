import {Coins} from 'lucide-react';

interface MyCoinsBadgeProps {
  coins?: number;
  valueLabel?: string;
  subLabel?: string;
  onOpenCoins?: () => void;
}

export function MyCoinsBadge({
  coins = 0,
  valueLabel,
  subLabel = 'My Coins',
  onOpenCoins,
}: MyCoinsBadgeProps) {
  const displayValue = valueLabel ?? `${coins} Coins`;

  return (
    <button
      type="button"
      onClick={onOpenCoins}
      className="group w-full h-full min-w-0 text-left bento-card bento-card-interactive rounded-2xl p-3.5 sm:p-4 hover:border-orange-300/90 flex flex-col justify-between gap-2.5 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
      aria-label={`${subLabel}: ${displayValue}`}
    >
      <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-200/80 text-[#EA580C] flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
        <Coins className="w-5 h-5" strokeWidth={2.2} />
      </div>
      <div className="min-w-0">
        <p className="text-xs sm:text-sm font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-[#EA580C] transition-colors">
          {subLabel}
        </p>
        <p className="text-[11px] font-mono font-bold tabular-nums text-emerald-700 mt-1">
          {displayValue}
        </p>
      </div>
    </button>
  );
}
