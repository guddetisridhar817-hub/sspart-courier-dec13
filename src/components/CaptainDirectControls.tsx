import {useEffect, useState} from 'react';
import type {BeforeInstallPromptEvent} from './InstallAppCard';

export const CAPTAIN_LINK =
  'https://www.sspartcourier.online/?role=captain&view=sarathi';

export function isCaptainDirectExitSearch(
  search = typeof window !== 'undefined' ? window.location.search : ''
): boolean {
  try {
    const params = new URLSearchParams(search);
    return (
      params.get('role') === 'captain' ||
      params.get('view') === 'sarathi' ||
      params.get('source') === 'homescreen'
    );
  } catch {
    return false;
  }
}

export function exitCaptainDirectApp() {
  try {
    window.close();
  } catch {
    // ignore
  }
  window.location.replace('about:blank');
}

export function useCaptainDirectExit() {
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    const isCaptainLink = isCaptainDirectExitSearch(window.location.search);
    setLocked(isCaptainLink);
    if (!isCaptainLink) return;

    const currentState = window.history.state as {sspartCaptainLock?: boolean} | null;
    if (!currentState?.sspartCaptainLock) {
      window.history.pushState({sspartCaptainLock: true}, '', window.location.href);
    }

    const onPopState = () => {
      exitCaptainDirectApp();
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  return locked;
}

const STANDALONE_PERMS_KEY = 'sspart_captain_standalone_perms_v1';

function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & {standalone?: boolean}).standalone === true
  );
}

async function requestCaptainGpsAndNotifications(): Promise<string> {
  const parts: string[] = [];

  // 1) Request high-accuracy Live GPS Location permission
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    parts.push('మీ ఫోన్‌లో GPS లొకేషన్ సపోర్ట్ లేదు.');
  } else {
    const gpsResult = await new Promise<'granted' | 'denied' | 'error'>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = Number(pos.coords.latitude.toFixed(6));
          const lng = Number(pos.coords.longitude.toFixed(6));
          window.dispatchEvent(new CustomEvent('sspart-captain-gps', {detail: {lat, lng}}));
          resolve('granted');
        },
        (err) => {
          if (err.code === err.PERMISSION_DENIED) {
            resolve('denied');
          } else {
            resolve('error');
          }
        },
        {enableHighAccuracy: true, timeout: 12000, maximumAge: 0}
      );
    });

    if (gpsResult === 'granted') {
      parts.push('లైవ్ GPS లొకేషన్ అనుమతి వచ్చింది ✓');
    } else if (gpsResult === 'denied') {
      parts.push('లొకేషన్ ఆఫ్‌లో ఉంది. ఫోన్ Settings → Location → Allow ఆన్ చేయండి.');
    } else {
      parts.push('GPS సిగ్నల్ రాలేదు. ఫోన్ Location ఆన్ చేసి మళ్లీ ప్రయత్నించండి.');
    }
  }

  // 2) Request Notification permission
  if (typeof window !== 'undefined' && 'Notification' in window) {
    try {
      const perm =
        Notification.permission === 'default'
          ? await Notification.requestPermission()
          : Notification.permission;
      if (perm === 'granted') {
        parts.push('నోటిఫికేషన్ అలర్ట్‌లు ఆన్ అయ్యాయి ✓');
      } else {
        parts.push('నోటిఫికేషన్ల కోసం Settings లో Allow నొక్కండి.');
      }
    } catch {
      // ignore restricted notification environments
    }
  }

  return parts.join(' ');
}

export function CaptainDownloadButton() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(() =>
    typeof window !== 'undefined' ? window.__sspartDeferredInstallPrompt ?? null : null
  );
  const [msg, setMsg] = useState('');
  const [permMsg, setPermMsg] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.__sspartDeferredInstallPrompt) {
      setPromptEvent(window.__sspartDeferredInstallPrompt);
    }
    const handler = (e: Event) => {
      e.preventDefault();
      const evt = e as BeforeInstallPromptEvent;
      window.__sspartDeferredInstallPrompt = evt;
      setPromptEvent(evt);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // On first open in standalone (installed Home Screen) mode, automatically request GPS + Notification permissions
  useEffect(() => {
    if (!isRunningStandalone()) return;
    try {
      if (window.localStorage.getItem(STANDALONE_PERMS_KEY) === '1') return;
      window.localStorage.setItem(STANDALONE_PERMS_KEY, '1');
    } catch {
      // ignore storage errors
    }
    void requestCaptainGpsAndNotifications().then((statusText) => {
      if (statusText) setPermMsg(statusText);
    });
  }, []);

  const handleDownload = async () => {
    if (isBusy) return;
    setIsBusy(true);
    try {
      const activePrompt = promptEvent ?? window.__sspartDeferredInstallPrompt ?? null;
      if (activePrompt) {
        await activePrompt.prompt();
        const choice = await activePrompt.userChoice;
        window.__sspartDeferredInstallPrompt = null;
        setPromptEvent(null);
        setMsg(
          choice.outcome === 'accepted'
            ? 'హోమ్ పేజీలో యాడ్ అయ్యింది.'
            : 'క్యాన్సిల్ అయ్యింది.'
        );
      } else if (isRunningStandalone()) {
        setMsg('యాప్ ఇప్పటికే హోమ్ స్క్రీన్‌లో ఇన్‌స్టాల్ అయ్యింది.');
      } else {
        setMsg("Chrome మెనూ (⋮) లో 'Add to Home screen' నొక్కండి.");
      }

      const statusText = await requestCaptainGpsAndNotifications();
      setPermMsg(statusText);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-1">
      <button
        type="button"
        disabled={isBusy}
        onClick={() => void handleDownload()}
        className="w-full rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-70 py-2.5 text-sm font-bold text-slate-950 transition-colors cursor-pointer"
      >
        యాప్ డౌన్‌లోడ్ (Home Screen)
      </button>
      {msg && <p className="text-xs text-slate-200">{msg}</p>}
      {permMsg && <p className="text-[11px] leading-snug text-amber-200">{permMsg}</p>}
    </div>
  );
}
