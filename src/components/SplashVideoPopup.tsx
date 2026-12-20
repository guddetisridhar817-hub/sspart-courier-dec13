import {useCallback, useEffect, useRef, useState} from 'react';

export interface FastSplashVideoPopupProps {
  videoSrc?: string;
  onFinish?: () => void;
}

export function FastSplashVideoPopup({
  videoSrc = '/assets/aistudio/Untitled_-_20_December_2026_at_05.18.34_8968685d.mp4',
  onFinish,
}: FastSplashVideoPopupProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const closedRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);

  const closePopup = useCallback(() => {
    if (closedRef.current) return;
    closedRef.current = true;
    setVisible(false);
    onFinishRef.current?.();
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    // Safety fallback timer so slow networks never delay entering the app
    const fallbackTimer = window.setTimeout(() => {
      closePopup();
    }, 5500);
    v.play().catch(() => {});
    return () => window.clearTimeout(fallbackTimer);
  }, [closePopup]);

  if (!visible) return null;

  return (
    <div
      onClick={closePopup}
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-[#8b005d] p-4"
    >
      {!ready && (
        <div className="text-center text-white font-bold text-xl animate-pulse">
          Sspart Courier
        </div>
      )}
      <video
        ref={videoRef}
        src={videoSrc}
        autoPlay
        muted
        playsInline
        preload="auto"
        disablePictureInPicture
        onCanPlay={() => {
          setReady(true);
          videoRef.current?.play().catch(() => {});
        }}
        onEnded={closePopup}
        onError={closePopup}
        className={`w-full max-w-sm rounded-2xl shadow-2xl transition-opacity duration-150 ${
          ready ? 'opacity-100' : 'opacity-0 absolute'
        }`}
      />
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          closePopup();
        }}
        className="absolute top-4 right-4 min-h-[32px] rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white hover:bg-black/75 transition-colors cursor-pointer"
      >
        Skip
      </button>
    </div>
  );
}

export const SplashVideoPopup = FastSplashVideoPopup;
