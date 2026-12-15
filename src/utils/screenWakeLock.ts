let wakeLockSentinel: WakeLockSentinel | null = null;
let isDriverOnline = false;
let visibilityBound = false;

function ensureVisibilityListener(): void {
  if (visibilityBound || typeof document === 'undefined') return;
  visibilityBound = true;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && isDriverOnline) {
      void enableDriverScreenKeepAwake();
    }
  });
}

export async function enableDriverScreenKeepAwake(): Promise<boolean> {
  isDriverOnline = true;
  ensureVisibilityListener();

  if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) {
    return false;
  }

  try {
    if (!wakeLockSentinel || wakeLockSentinel.released) {
      const sentinel = await navigator.wakeLock.request('screen');
      wakeLockSentinel = sentinel;
      sentinel.addEventListener('release', () => {
        if (wakeLockSentinel === sentinel) {
          wakeLockSentinel = null;
        }
        if (
          isDriverOnline &&
          typeof document !== 'undefined' &&
          document.visibilityState === 'visible'
        ) {
          void enableDriverScreenKeepAwake();
        }
      });
    }
    return true;
  } catch (err) {
    console.warn('Screen Wake Lock request skipped:', err);
    return false;
  }
}

export async function disableDriverScreenLockOnLogout(): Promise<void> {
  isDriverOnline = false;
  const active = wakeLockSentinel;
  wakeLockSentinel = null;

  try {
    if (active && !active.released) {
      await active.release();
    }
  } catch (err) {
    console.warn('Screen Wake Lock release warning:', err);
  }
}
