import {useEffect, useState, type ReactNode} from 'react';

interface DriverSelfieAvatarProps {
  src?: string | null;
  name?: string;
  alt?: string;
  className?: string;
  fallbackClassName?: string;
  fallbackIcon?: ReactNode;
}

export function DriverSelfieAvatar({
  src,
  name = '',
  alt,
  className = 'w-10 h-10 rounded-full object-cover border-2 border-emerald-400 bg-white shrink-0',
  fallbackClassName = 'w-10 h-10 rounded-full border-2 border-emerald-300 bg-emerald-100 text-emerald-900 font-extrabold text-xs flex items-center justify-center shrink-0',
  fallbackIcon,
}: DriverSelfieAvatarProps) {
  const [failed, setFailed] = useState(false);
  const cleanSrc = (src || '').trim();
  const isValid =
    cleanSrc.startsWith('data:image/') ||
    cleanSrc.startsWith('https://') ||
    cleanSrc.startsWith('http://');

  useEffect(() => {
    setFailed(false);
  }, [cleanSrc]);

  if (isValid && !failed) {
    return (
      <img
        src={cleanSrc}
        alt={alt || name || 'Driver'}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={className}
      />
    );
  }

  const trimmedName = (name || '').trim();
  const initial = trimmedName ? trimmedName.charAt(0).toUpperCase() : '';

  return (
    <div
      aria-label={alt || name || 'Driver'}
      className={fallbackClassName}
    >
      {initial || fallbackIcon || 'D'}
    </div>
  );
}
