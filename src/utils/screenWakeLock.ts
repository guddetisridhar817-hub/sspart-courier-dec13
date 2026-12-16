let wakeLockSentinel: WakeLockSentinel | null = null;
let fallbackVideo: HTMLVideoElement | null = null;
let keepAwakeActive = false;
let listenersAttached = false;

const BLANK_LOOP_MP4_DATA_URI =
  'data:video/mp4;base64,AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAAIZnJlZQAAAs1tZGF0AAACrgYF//+q3EXpvebZSLeWLNgg2SPu73gyNjQgLSBjb3JlIDE0OCByMjc5NSBkY2Y5ZWE4IC0gSC4yNjQvTVBFRy00IEFWQyBlbmNvZGVkIC0gQ29weWxlZnQgMjAwMy0yMDE3IC0gaHR0cDovL3d3dy52aWRlb2xhbi5vcmcveDI2NC5odG1sIC0gb3B0aW9uczogY2FiYWM9MSByZWYzPSAxIGRlYmxvY2s9MTowOjAgYW5hbHlzaWQ9MHgzOjB4MTEgbWU9aGV4IHN1Ym1lPTcgHBk=';

function startSilentVideoFallback(): void {
  if (typeof document === 'undefined' || !document.body || fallbackVideo) return;

  const video = document.createElement('video');
  video.setAttribute('playsinline', '');
  video.setAttribute('muted', '');
  video.setAttribute('loop', '');
  video.setAttribute('aria-hidden', 'true');
  video.muted = true;
  video.playsInline = true;
  video.loop = true;
  video.src = BLANK_LOOP_MP4_DATA_URI;
  video.className = 'fixed bottom-0 right-0 w-px h-px opacity-[0.001] pointer-events-none';

  document.body.appendChild(video);
  fallbackVideo = video;

  video.play().catch(() => {
    // Will resume cleanly on first user gesture (pointerdown / touchstart)
  });
}

function stopSilentVideoFallback(): void {
  if (!fallbackVideo) return;
  try {
    fallbackVideo.pause();
    fallbackVideo.remove();
  } catch {
    // Ignore DOM cleanup errors
  }
  fallbackVideo = null;
}

async function requestSystemWakeLock(): Promise<boolean> {
  if (
    typeof navigator === 'undefined' ||
    typeof document === 'undefined' ||
    !('wakeLock' in navigator) ||
    document.visibilityState !== 'visible'
  ) {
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
        if (keepAwakeActive && document.visibilityState === 'visible') {
          void requestSystemWakeLock();
        }
      });
    }
    return true;
  } catch {
    // Silent looping video fallback handles devices/browsers blocking WakeLock
    return false;
  }
}

function handleUserGesture(): void {
  if (!keepAwakeActive) return;
  void requestSystemWakeLock();
  if (fallbackVideo && fallbackVideo.paused) {
    fallbackVideo.play().catch(() => {});
  }
}

function onVisibilityChange(): void {
  if (typeof document === 'undefined') return;
  if (document.visibilityState === 'visible' && keepAwakeActive) {
    void requestSystemWakeLock();
    if (fallbackVideo && fallbackVideo.paused) {
      fallbackVideo.play().catch(() => {});
    }
  }
}

function attachKeepAwakeListeners(): void {
  if (listenersAttached || typeof document === 'undefined') return;
  listenersAttached = true;
  document.addEventListener('visibilitychange', onVisibilityChange);
  document.addEventListener('pointerdown', handleUserGesture, {passive: true});
  document.addEventListener('touchstart', handleUserGesture, {passive: true});
}

function detachKeepAwakeListeners(): void {
  if (!listenersAttached || typeof document === 'undefined') return;
  listenersAttached = false;
  document.removeEventListener('visibilitychange', onVisibilityChange);
  document.removeEventListener('pointerdown', handleUserGesture);
  document.removeEventListener('touchstart', handleUserGesture);
}

export async function startDriverScreenLockGuard(): Promise<boolean> {
  keepAwakeActive = true;
  startSilentVideoFallback();
  attachKeepAwakeListeners();
  return requestSystemWakeLock();
}

export async function stopDriverScreenLockGuardOnLogout(): Promise<void> {
  keepAwakeActive = false;
  detachKeepAwakeListeners();

  const active = wakeLockSentinel;
  wakeLockSentinel = null;

  if (active && !active.released) {
    try {
      await active.release();
    } catch {
      // Ignore release errors
    }
  }
  stopSilentVideoFallback();
}

export const enableDriverScreenKeepAwake = startDriverScreenLockGuard;
export const disableDriverScreenLockOnLogout = stopDriverScreenLockGuardOnLogout;
