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
      className="flex-1 min-w-0 min-h-[46px] px-2.5 sm:px-3.5 py-1.5 rounded-[14px] border-2 border-[#facc15] bg-[#141c2f] hover:bg-[#1c2640] text-white font-display flex items-center justify-between gap-1.5 sm:gap-2 box-border cursor-pointer shadow-[0_8px_20px_-8px_rgba(250,204,21,0.38)] tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15]"
      aria-label={`${subLabel}: ${displayValue}`}
    >
      <span className="text-[15px] sm:text-[17px] leading-none shrink-0" aria-hidden="true">
        🪙
      </span>
      <span className="flex flex-col items-start min-w-0 flex-1">
        <span className="text-[10px] sm:text-[10.5px] font-bold text-[#facc15] leading-[1.15] whitespace-nowrap truncate max-w-full">
          {subLabel}
        </span>
        <span className="text-[12px] sm:text-[13px] font-extrabold text-white leading-[1.2] tabular-nums whitespace-nowrap truncate max-w-full">
          {displayValue}
        </span>
      </span>
      <span className="text-[15px] sm:text-[16px] font-bold text-[#e2e8f0] leading-none shrink-0" aria-hidden="true">
        ›
      </span>
    </button>
  );
}
