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
        className="w-full min-w-0 min-h-[52px] text-left rounded-2xl px-4 py-3 bg-gradient-to-r from-[#FACC15] via-[#FBBF24] to-[#F59E0B] text-slate-950 shadow-[0_10px_24px_-8px_rgba(250,204,21,0.48)] border-2 border-[#FEF08A]/85 hover:brightness-105 tap-spring transition-all flex items-center justify-between gap-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDE047]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-slate-950/15 border border-slate-950/20 flex items-center justify-center shrink-0">
            <Download className="w-[18px] h-[18px] text-slate-950" strokeWidth={2.4} />
          </div>
          <div className="min-w-0">
            <p className="text-sm sm:text-base font-extrabold leading-tight tracking-tight text-slate-950 truncate">
              {isInstalled ? 'App Installed' : 'Install App'}
            </p>
            <p className="text-[11px] sm:text-xs font-bold text-slate-900/90 truncate mt-0.5">
              {lang === 'te'
                ? 'యాప్ ఇన్‌స్టాల్ చేసుకోండి · Get Fast Delivery & Updates'
                : 'Install App · Get Fast Delivery & Updates'}
            </p>
          </div>
        </div>

        <span className="px-2.5 py-1 rounded-xl bg-slate-950 text-[#FACC15] text-[11px] font-extrabold uppercase tracking-wide shrink-0 shadow-xs">
          {isInstalled ? 'READY' : 'FREE'}
        </span>
      </button>

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-guide-title"
          onClick={() => setShowIOSGuide(false)}
          className="fixed inset-0 z-[90] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-white text-slate-900 p-6 shadow-2xl border border-slate-200 space-y-4 relative"
          >
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              aria-label="Close"
              className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 pr-8">
              <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h3 id="ios-install-guide-title" className="text-base font-extrabold text-slate-900">
                  {lang === 'te' ? 'iPhone / iPad లో ఇన్‌స్టాల్ చేయండి' : 'Install on iPhone / iPad'}
                </h3>
                <p className="text-xs text-slate-500">S Spot Courier</p>
              </div>
            </div>

            <ol className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="font-mono font-bold text-amber-600">1.</span>
                <span>
                  {lang === 'te' ? (
                    <>
                      Safari లో క్రింద ఉన్న <strong>Share</strong>{' '}
                      <Share className="w-3.5 h-3.5 inline text-[#2563EB]" /> బటన్‌ను నొక్కండి.
                    </>
                  ) : (
                    <>
                      Tap the <strong>Share</strong>{' '}
                      <Share className="w-3.5 h-3.5 inline text-[#2563EB]" /> button in Safari.
                    </>
                  )}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono font-bold text-amber-600">2.</span>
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
              className="w-full min-h-[44px] rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold cursor-pointer"
            >
              {lang === 'te' ? 'సరే' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
