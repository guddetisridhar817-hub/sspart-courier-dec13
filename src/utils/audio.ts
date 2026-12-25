const RINGTONE_SFX_URL = 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3';

let ringtoneAudio: HTMLAudioElement | null = null;
let ringtoneIntervalId: number | null = null;
let sharedAudioCtx: AudioContext | null = null;
let partnerRingIntervalId: number | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as Window & {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctor();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playBeepPair() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  [880, 1174.66].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.16);
    gain.gain.setValueAtTime(0.001, now + idx * 0.16);
    gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.16 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.16);
    osc.stop(now + idx * 0.16 + 0.3);
  });
}

function startFallbackRingLoop() {
  if (ringtoneIntervalId !== null) return;
  playBeepPair();
  ringtoneIntervalId = window.setInterval(() => {
    playBeepPair();
  }, 1600);
}

export function playIncomingRingtone() {
  if (typeof window === 'undefined') return;
  try {
    if (!ringtoneAudio) {
      ringtoneAudio = new Audio(RINGTONE_SFX_URL);
      ringtoneAudio.loop = true;
      ringtoneAudio.volume = 0.85;
    }
    const playPromise = ringtoneAudio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        startFallbackRingLoop();
      });
    }
  } catch {
    startFallbackRingLoop();
  }
}

export function stopIncomingRingtone() {
  if (ringtoneAudio) {
    ringtoneAudio.pause();
    ringtoneAudio.currentTime = 0;
  }
  if (ringtoneIntervalId !== null) {
    window.clearInterval(ringtoneIntervalId);
    ringtoneIntervalId = null;
  }
}

export async function requestAlertPermissions(): Promise<NotificationPermission | 'unsupported'> {
  getAudioContext();
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'default') {
    try {
      return await Notification.requestPermission();
    } catch {
      return Notification.permission;
    }
  }
  return Notification.permission;
}

export function showBrowserNotification(
  title: string,
  body: string,
  options?: {url?: string; bookingId?: string; vibrate?: number[]}
) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const vibratePattern = options?.vibrate ?? [300, 120, 300, 120, 450];
  const tag = options?.bookingId
    ? `sspart-booking-${options.bookingId}`
    : 'sspart-booking-alert';

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => {
        const reg = regs[0];
        if (reg && 'showNotification' in reg) {
          return reg.showNotification(title, {
            body,
            icon: '/pwa-192x192.png',
            badge: '/pwa-192x192.png',
            requireInteraction: true,
            tag,
            data: {url: options?.url || '', bookingId: options?.bookingId || ''},
            ...(typeof navigator !== 'undefined' ? ({vibrate: vibratePattern} as NotificationOptions) : {}),
          });
        }
        new Notification(title, {
          body,
          icon: '/pwa-192x192.png',
          tag,
        });
        return undefined;
      })
      .catch(() => {
        try {
          new Notification(title, {
            body,
            icon: '/pwa-192x192.png',
            tag,
          });
        } catch {
          // Ignore notification errors in restricted contexts
        }
      });
    return;
  }

  try {
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      tag,
    });
  } catch {
    // Ignore notification errors in restricted contexts
  }
}

export function triggerAlertVibration(pattern: number[] = [220, 100, 220, 100, 320]) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore vibration errors
    }
  }
}

export function unlockAudioContext(): void {
  getAudioContext();
}

function withUnlockedAudio(playFn: (ctx: AudioContext) => void): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx
      .resume()
      .then(() => playFn(ctx))
      .catch(() => playFn(ctx));
  } else {
    playFn(ctx);
  }
}

function scheduleBellNote(
  ctx: AudioContext,
  freq: number,
  startAt: number,
  duration: number,
  peakGain: number,
  wave: OscillatorType = 'sine',
  withHarmonic = true
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(freq, startAt);

  gain.gain.setValueAtTime(0.0008, startAt);
  gain.gain.exponentialRampToValueAtTime(peakGain, startAt + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0008, startAt + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startAt);
  osc.stop(startAt + duration + 0.03);

  if (withHarmonic) {
    const overtone = ctx.createOscillator();
    const overtoneGain = ctx.createGain();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, startAt);

    overtoneGain.gain.setValueAtTime(0.0005, startAt);
    overtoneGain.gain.exponentialRampToValueAtTime(peakGain * 0.25, startAt + 0.014);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0005, startAt + Math.min(duration * 0.65, 0.35));

    overtone.connect(overtoneGain);
    overtoneGain.connect(ctx.destination);
    overtone.start(startAt);
    overtone.stop(startAt + Math.min(duration * 0.7, 0.38));
  }
}

export function playLoginSound() {
  withUnlockedAudio((ctx) => {
    const now = ctx.currentTime;
    // Uplifting Courier Duty Online Ringtone: C5 -> E5 -> G5 -> B5 -> C6 + warm chord shimmer
    const melody: Array<{freq: number; offset: number; dur: number; vol: number}> = [
      {freq: 523.25, offset: 0.0, dur: 0.3, vol: 0.2},
      {freq: 659.25, offset: 0.11, dur: 0.3, vol: 0.2},
      {freq: 783.99, offset: 0.22, dur: 0.34, vol: 0.22},
      {freq: 987.77, offset: 0.34, dur: 0.34, vol: 0.19},
      {freq: 1046.5, offset: 0.47, dur: 0.78, vol: 0.24},
    ];
    melody.forEach((n) => {
      scheduleBellNote(ctx, n.freq, now + n.offset, n.dur, n.vol, 'sine', true);
    });
    // Warm resolving chord pad under final C6 note
    scheduleBellNote(ctx, 523.25, now + 0.47, 0.75, 0.11, 'triangle', false);
    scheduleBellNote(ctx, 783.99, now + 0.47, 0.75, 0.11, 'sine', false);
  });
  triggerAlertVibration([90, 50, 120]);
}

export function playLogoutSound() {
  withUnlockedAudio((ctx) => {
    const now = ctx.currentTime;
    // Gentle Farewell / Duty Offline Ringtone: G5 -> E5 -> D5 -> C5 + soft C4 resolve
    const melody: Array<{freq: number; offset: number; dur: number; vol: number}> = [
      {freq: 783.99, offset: 0.0, dur: 0.3, vol: 0.18},
      {freq: 659.25, offset: 0.14, dur: 0.3, vol: 0.18},
      {freq: 587.33, offset: 0.28, dur: 0.32, vol: 0.17},
      {freq: 523.25, offset: 0.43, dur: 0.72, vol: 0.2},
    ];
    melody.forEach((n) => {
      scheduleBellNote(ctx, n.freq, now + n.offset, n.dur, n.vol, 'triangle', true);
    });
    scheduleBellNote(ctx, 261.63, now + 0.43, 0.68, 0.1, 'sine', false);
  });
  triggerAlertVibration([70, 40, 70]);
}

export function playDutySound(state: 'ON' | 'OFF'): void {
  try {
    withUnlockedAudio((ctx) => {
      const now = ctx.currentTime;
      if (state === 'ON') {
        // Strong ascending Duty ON chime: C5 -> E5 -> G5 -> C6 -> E6 with warm chord shimmer
        const melody: Array<{freq: number; offset: number; dur: number; vol: number}> = [
          {freq: 523.25, offset: 0.0, dur: 0.22, vol: 0.26},
          {freq: 659.25, offset: 0.09, dur: 0.24, vol: 0.27},
          {freq: 783.99, offset: 0.18, dur: 0.26, vol: 0.28},
          {freq: 1046.5, offset: 0.28, dur: 0.38, vol: 0.3},
          {freq: 1318.51, offset: 0.4, dur: 0.62, vol: 0.28},
        ];
        melody.forEach((n) => {
          scheduleBellNote(ctx, n.freq, now + n.offset, n.dur, n.vol, 'triangle', true);
        });
        scheduleBellNote(ctx, 523.25, now + 0.4, 0.58, 0.14, 'sine', false);
        scheduleBellNote(ctx, 1046.5, now + 0.4, 0.58, 0.14, 'sine', false);
      } else {
        // Strong descending Duty OFF alert: A5 -> F5 -> D5 -> A4 with firm double-drop finish
        const melody: Array<{freq: number; offset: number; dur: number; vol: number}> = [
          {freq: 880.0, offset: 0.0, dur: 0.22, vol: 0.24},
          {freq: 698.46, offset: 0.11, dur: 0.24, vol: 0.24},
          {freq: 587.33, offset: 0.22, dur: 0.26, vol: 0.25},
          {freq: 440.0, offset: 0.34, dur: 0.44, vol: 0.26},
          {freq: 329.63, offset: 0.52, dur: 0.55, vol: 0.22},
        ];
        melody.forEach((n) => {
          scheduleBellNote(ctx, n.freq, now + n.offset, n.dur, n.vol, 'sawtooth', false);
          scheduleBellNote(ctx, n.freq * 0.5, now + n.offset, n.dur, n.vol * 0.35, 'triangle', false);
        });
      }
    });
    triggerAlertVibration(state === 'ON' ? [110, 50, 150] : [160, 60, 100]);
  } catch {
    // Ignore audio errors in restricted contexts
  }
}

export function playSoundEffect(kind: 'success' | 'alert' | 'notify' | 'login' | 'logout') {
  if (kind === 'login') {
    playLoginSound();
    return;
  }
  if (kind === 'logout') {
    playLogoutSound();
    return;
  }
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  if (kind === 'success') {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.001, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.18);
    });
    triggerAlertVibration([90, 60, 120]);
    return;
  }
  if (kind === 'notify') {
    [660, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.11 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.2);
    });
    triggerAlertVibration([120, 80, 140]);
    return;
  }
  playBeepPair();
  triggerAlertVibration([250, 100, 250]);
}

function playPartnerUrgentTone() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  [932.33, 1174.66, 1396.91].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + idx * 0.14);
    gain.gain.setValueAtTime(0.001, now + idx * 0.14);
    gain.gain.exponentialRampToValueAtTime(0.24, now + idx * 0.14 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.26);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.14);
    osc.stop(now + idx * 0.14 + 0.28);
  });
}

export function startPartnerRingtone() {
  if (typeof window === 'undefined') return;
  if (partnerRingIntervalId !== null) return;
  playIncomingRingtone();
  playPartnerUrgentTone();
  triggerAlertVibration([300, 120, 300, 120, 420]);
  partnerRingIntervalId = window.setInterval(() => {
    playPartnerUrgentTone();
    triggerAlertVibration([240, 100, 240]);
  }, 2200);
}

export function stopPartnerRingtone() {
  stopIncomingRingtone();
  if (partnerRingIntervalId !== null) {
    window.clearInterval(partnerRingIntervalId);
    partnerRingIntervalId = null;
  }
}
