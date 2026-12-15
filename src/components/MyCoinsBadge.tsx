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
      className="flex-none w-[138px] min-h-[46px] px-[10px] py-[6px] rounded-[14px] border-2 border-[#facc15] bg-[#141c2f] hover:bg-[#1c2640] text-white font-display flex items-center justify-between gap-[6px] box-border cursor-pointer shadow-[0_8px_20px_-8px_rgba(250,204,21,0.38)] tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15]"
      aria-label={`${subLabel}: ${displayValue}`}
    >
      <span className="text-[17px] leading-none shrink-0" aria-hidden="true">
        🪙
      </span>
      <span className="flex flex-col items-start min-w-0 flex-1">
        <span className="text-[10.5px] font-bold text-[#facc15] leading-[1.15] whitespace-nowrap">
          {subLabel}
        </span>
        <span className="text-[13px] font-extrabold text-white leading-[1.2] tabular-nums whitespace-nowrap truncate max-w-full">
          {displayValue}
        </span>
      </span>
      <span className="text-[16px] font-bold text-[#e2e8f0] leading-none shrink-0" aria-hidden="true">
        ›
      </span>
    </button>
  );
}
