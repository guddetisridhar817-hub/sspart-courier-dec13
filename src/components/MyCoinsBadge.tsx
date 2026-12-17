import React from 'react';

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
      className="flex-1 min-w-0 min-h-[52px] px-3 sm:px-4 py-2.5 rounded-2xl border-2 border-[#FACC15] bg-[#0F172A] hover:bg-[#172554] text-white font-display font-extrabold flex items-center justify-between gap-2 box-border cursor-pointer shadow-[0_10px_24px_-8px_rgba(250,204,21,0.34)] tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
      aria-label={`${subLabel}: ${displayValue}`}
    >
      <span className="text-[18px] leading-none shrink-0" aria-hidden="true">
        🪙
      </span>
      <span className="flex flex-col items-start min-w-0 flex-1">
        <span className="text-[10.5px] sm:text-[11px] font-extrabold text-[#FACC15] leading-[1.15] whitespace-nowrap truncate max-w-full">
          {subLabel}
        </span>
        <span className="text-[13px] sm:text-[14px] font-extrabold text-white leading-[1.2] tabular-nums whitespace-nowrap truncate max-w-full">
          {displayValue}
        </span>
      </span>
      <span className="text-[16px] font-extrabold text-[#FDE047] leading-none shrink-0" aria-hidden="true">
        ›
      </span>
    </button>
  );
}
