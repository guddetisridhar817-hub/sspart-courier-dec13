import {useEffect, useState, type ReactNode} from 'react';

interface DriverSplashGateProps {
  children: ReactNode;
  splashSrc?: string;
  durationMs?: number;
}

export default function DriverSplashGate({
  children,
  splashSrc = '/driver-splash.jpg',
  durationMs = 1600,
}: DriverSplashGateProps) {
  const isDriverSarathi =
    typeof window !== 'undefined' &&
    (() => {
      const params = new URLSearchParams(window.location.search);
      return params.get('role') === 'captain' && params.get('view') === 'sarathi';
    })();

  const [showSplash, setShowSplash] = useState(isDriverSarathi);

  useEffect(() => {
    if (!isDriverSarathi) {
      setShowSplash(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setShowSplash(false);
    }, durationMs);
    return () => window.clearTimeout(timer);
  }, [isDriverSarathi, durationMs]);

  if (showSplash) {
    return (
      <div className="fixed inset-0 w-screen h-[100dvh] z-[99999] bg-[#FFD600] overflow-hidden">
        <img
          src={splashSrc}
          alt="MitroSpot.online Driver Sarathi"
          className="w-full h-full object-cover object-center block"
        />
      </div>
    );
  }

  return <>{children}</>;
}
