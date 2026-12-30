import React from 'react';
import {Clock} from 'lucide-react';

export const RIDEGO_PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=com.ridego.passenger';
export const RIDEGO_WEB_FALLBACK_URL = 'https://ridegomobility.com';
const RIDEGO_MARKET_URL = 'market://details?id=com.ridego.passenger';

function openExternalUrl(url: string) {
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

interface InstantSameDayButtonProps {
  className?: string;
  label?: string;
  variant?: 'standalone' | 'inline';
}

export default function InstantSameDayButton({
  className = '',
  label = 'Instant & Same-Day Delivery...',
  variant = 'standalone',
}: InstantSameDayButtonProps) {
  const isAndroid =
    typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent);

  const handleAndroidClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    let appOpened = false;
    const onVisibilityChange = () => {
      if (document.hidden) appOpened = true;
    };
    document.addEventListener('visibilitychange', onVisibilityChange, {once: true});

    window.location.href = RIDEGO_MARKET_URL;

    window.setTimeout(() => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (!appOpened && !document.hidden) {
        openExternalUrl(RIDEGO_PLAY_STORE_URL);
      }
    }, 800);
  };

  if (variant === 'inline') {
    return (
      <a
        href={isAndroid ? RIDEGO_PLAY_STORE_URL : RIDEGO_WEB_FALLBACK_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={isAndroid ? handleAndroidClick : undefined}
        className={`inline-flex items-center gap-1.5 min-w-0 text-white hover:text-[#f6c41c] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c41c] rounded-lg ${className}`}
      >
        <Clock className="w-4 h-4 text-[#f6c41c] shrink-0" strokeWidth={2.2} />
        <span className="truncate underline decoration-white/35 underline-offset-2 hover:decoration-[#f6c41c]">
          {label}
        </span>
      </a>
    );
  }

  return (
    <a
      href={isAndroid ? RIDEGO_PLAY_STORE_URL : RIDEGO_WEB_FALLBACK_URL}
      target="_blank"
      rel="noopener noreferrer"
      onClick={isAndroid ? handleAndroidClick : undefined}
      className={`w-full rounded-[10px] bg-[#14532d] hover:bg-[#0f4223] text-white px-[18px] py-[14px] font-semibold flex items-center gap-2.5 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c41c] ${className}`}
    >
      <Clock className="w-4 h-4 text-[#f6c41c] shrink-0" strokeWidth={2.2} aria-hidden="true" />
      <span className="truncate">{label}</span>
    </a>
  );
}
