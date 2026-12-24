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

export function CaptainDownloadButton() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(() =>
    typeof window !== 'undefined' ? window.__sspartDeferredInstallPrompt ?? null : null
  );
  const [msg, setMsg] = useState('');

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

  const handleDownload = async () => {
    const activePrompt = promptEvent ?? window.__sspartDeferredInstallPrompt ?? null;
    if (!activePrompt) {
      setMsg("Chrome మెనూ (⋮) లో 'Add to Home screen' నొక్కండి.");
      return;
    }
    await activePrompt.prompt();
    const choice = await activePrompt.userChoice;
    window.__sspartDeferredInstallPrompt = null;
    setPromptEvent(null);
    setMsg(
      choice.outcome === 'accepted'
        ? 'హోమ్ పేజీలో యాడ్ అయ్యింది.'
        : 'క్యాన్సిల్ అయ్యింది.'
    );
  };

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => void handleDownload()}
        className="w-full rounded-xl bg-amber-400 hover:bg-amber-300 py-2.5 text-sm font-bold text-slate-950 transition-colors cursor-pointer"
      >
        యాప్ డౌన్‌లోడ్ (Home Screen)
      </button>
      {msg && <p className="text-xs text-slate-300">{msg}</p>}
    </div>
  );
}
