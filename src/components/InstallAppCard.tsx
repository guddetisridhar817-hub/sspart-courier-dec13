import {useEffect, useState} from 'react';
import {Download, Share, Smartphone, X} from 'lucide-react';
import type {Lang} from '../types';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'; platform: string}>;
}

declare global {
  interface Window {
    __sspartDeferredInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

interface InstallAppCardProps {
  lang?: Lang;
  onNotify?: (msg: string) => void;
}

export function InstallAppCard({lang = 'te', onNotify}: InstallAppCardProps) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(() =>
    typeof window !== 'undefined' ? window.__sspartDeferredInstallPrompt ?? null : null
  );
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as {standalone?: boolean}).standalone === true;
    if (standalone) {
      setIsInstalled(true);
    }

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    if (window.__sspartDeferredInstallPrompt) {
      setDeferredPrompt(window.__sspartDeferredInstallPrompt);
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      const promptEvt = e as BeforeInstallPromptEvent;
      window.__sspartDeferredInstallPrompt = promptEvt;
      setDeferredPrompt(promptEvt);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      window.__sspartDeferredInstallPrompt = null;
      setDeferredPrompt(null);
      onNotify?.(
        lang === 'te' ? 'S Spot Courier యాప్ ఇన్‌స్టాల్ అయింది!' : 'S Spot Courier app installed!'
      );
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [lang, onNotify]);

  const handleInstallClick = async () => {
    if (isInstalled) {
      onNotify?.(
        lang === 'te' ? 'యాప్ ఇప్పటికే ఇన్‌స్టాల్ అయి ఉంది.' : 'App is already installed.'
      );
      return;
    }

    const activePrompt = deferredPrompt ?? window.__sspartDeferredInstallPrompt ?? null;
    if (activePrompt) {
      try {
        await activePrompt.prompt();
        const choice = await activePrompt.userChoice;
        if (choice.outcome === 'accepted') {
          setIsInstalled(true);
        }
      } catch {
        // Ignore cancelled prompt errors
      } finally {
        window.__sspartDeferredInstallPrompt = null;
        setDeferredPrompt(null);
      }
      return;
    }

    if (isIOS) {
      setShowIOSGuide(true);
      return;
    }

    onNotify?.(
      lang === 'te'
        ? 'బ్రౌజర్ మెనూ (⋮) లో "Install App" లేదా "Add to Home screen" నొక్కండి.'
        : 'Tap "Install App" or "Add to Home screen" in your browser menu (⋮).'
    );
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleInstallClick()}
        className="group w-full h-full min-w-0 text-left bento-card bento-card-interactive rounded-2xl p-3.5 sm:p-4 hover:border-[#FACC15] flex flex-col justify-between gap-2.5 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
      >
        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#FF6B00] to-[#EA580C] text-white shadow-sm flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
          <Download className="w-5 h-5" strokeWidth={2.3} />
        </div>
        <div className="min-w-0">
          <p className="text-[length:var(--font-title)] font-bold text-[#2B1406] leading-snug line-clamp-2 group-hover:text-[#EA580C] transition-colors">
            {isInstalled
              ? lang === 'te'
                ? 'యాప్ ఇన్‌స్టాల్ అయింది'
                : 'App Installed'
              : lang === 'te'
                ? 'యాప్ ఇన్‌స్టాల్'
                : 'Install App'}
          </p>
          <p className="text-[length:var(--font-body)] font-bold text-[#C2410C] mt-0.5">
            {isInstalled
              ? lang === 'te'
                ? 'సిద్ధంగా ఉంది'
                : 'Ready to use'
              : lang === 'te'
                ? 'ఉచితం · వేగంగా'
                : 'Free · Fast'}
          </p>
        </div>
      </button>

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-guide-title"
          onClick={() => setShowIOSGuide(false)}
          className="fixed inset-0 z-[90] bg-[#160A04]/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-white text-[#2B1406] p-6 shadow-2xl border border-orange-200 space-y-4 relative"
          >
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              aria-label="Close"
              className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-orange-50 hover:bg-orange-100 text-[#6B3A1F] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 pr-8">
              <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-300 text-[#EA580C] flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h3 id="ios-install-guide-title" className="text-base font-extrabold text-[#2B1406]">
                  {lang === 'te' ? 'iPhone / iPad లో ఇన్‌స్టాల్ చేయండి' : 'Install on iPhone / iPad'}
                </h3>
                <p className="text-xs text-[#6B3A1F]">Sspart Courier</p>
              </div>
            </div>

            <ol className="space-y-2.5 text-sm text-[#4A2511] leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="font-mono font-bold text-[#EA580C]">1.</span>
                <span>
                  {lang === 'te' ? (
                    <>
                      Safari లో క్రింద ఉన్న <strong>Share</strong>{' '}
                      <Share className="w-3.5 h-3.5 inline text-[#EA580C]" /> బటన్‌ను నొక్కండి.
                    </>
                  ) : (
                    <>
                      Tap the <strong>Share</strong>{' '}
                      <Share className="w-3.5 h-3.5 inline text-[#EA580C]" /> button in Safari.
                    </>
                  )}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono font-bold text-[#EA580C]">2.</span>
                <span>
                  {lang === 'te' ? (
                    <>
                      కిందకు స్క్రోల్ చేసి <strong>Add to Home Screen</strong> నొక్కండి.
                    </>
                  ) : (
                    <>
                      Scroll down and tap <strong>Add to Home Screen</strong>.
                    </>
                  )}
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[44px] rounded-2xl bg-gradient-to-r from-[#FF6B00] to-[#EA580C] hover:brightness-110 text-white text-sm font-extrabold cursor-pointer"
            >
              {lang === 'te' ? 'సరే' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
