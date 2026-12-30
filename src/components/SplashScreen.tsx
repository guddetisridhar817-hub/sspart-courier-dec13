import React, { useEffect, useRef, useState } from "react";

interface SplashScreenProps {
  onFinish: () => void;
  durationMs?: number;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onFinish,
  durationMs = 2500,
}) => {
  const [fading, setFading] = useState(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    const fadeDelay = Math.max(0, durationMs - 400);
    const fadeTimer = setTimeout(() => {
      setFading(true);
    }, fadeDelay);

    const finishTimer = setTimeout(() => {
      onFinishRef.current();
    }, durationMs);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(finishTimer);
    };
  }, [durationMs]);

  return (
    <div
      id="splash-screen"
      data-splash="true"
      className={`splash-screen app-splash fixed inset-0 z-[9999] flex items-center justify-center bg-[#fff500] transition-opacity duration-[400ms] ${
        fading ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <img
        src="/mitrospot-splash.jpg"
        alt="MitroSpot.online"
        className="h-full w-full object-contain"
      />
    </div>
  );
};
