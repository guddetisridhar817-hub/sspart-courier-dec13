import {useEffect, useState, type ReactNode} from 'react';

interface AdminSplashGateProps {
  children: ReactNode;
  splashSrc?: string;
  durationMs?: number;
}

export default function AdminSplashGate({
  children,
  splashSrc = '/admin-splash.jpg',
  durationMs = 1500,
}: AdminSplashGateProps) {
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    document.body.setAttribute('data-route-admin', 'true');
    const timer = window.setTimeout(() => {
      setShowSplash(false);
    }, durationMs);
    return () => {
      window.clearTimeout(timer);
      if (!window.location.pathname.startsWith('/admin')) {
        document.body.removeAttribute('data-route-admin');
      }
    };
  }, [durationMs]);

  if (showSplash) {
    return (
      <div className="fixed inset-0 w-screen h-[100dvh] z-[99999] bg-[#FFD600] overflow-hidden">
        <img
          src={splashSrc}
          alt="MitroSpot.online Admin"
          className="w-full h-full object-cover object-center block"
        />
      </div>
    );
  }

  return <>{children}</>;
}
