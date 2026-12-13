import {BRAND_LOGO_URL} from '../constants';

interface BrandLogoProps {
  className?: string;
  alt?: string;
}

export function BrandLogo({
  className = 'w-9 h-9',
  alt = 'S Spot Courier - sspartcourier.online',
}: BrandLogoProps) {
  return (
    <img
      src={BRAND_LOGO_URL}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="eager"
      decoding="async"
      className={`rounded-full object-cover object-center shrink-0 select-none bg-white ${className}`}
    />
  );
}
