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

/**
 * Firm, unmistakable Offline alert ringtone:
 * Routes through a DynamicsCompressorNode for loud, clean leveling without clipping,
 * playing a double-pulse descending 660Hz -> 495Hz -> 330Hz sequence.
 */
export function playDutyOffRingtone(): void {
  try {
    withUnlockedAudio((ctx) => {
      try {
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-18, ctx.currentTime);
        compressor.knee.setValueAtTime(12, ctx.currentTime);
        compressor.ratio.setValueAtTime(8, ctx.currentTime);
        compressor.attack.setValueAtTime(0.003, ctx.currentTime);
        compressor.release.setValueAtTime(0.15, ctx.currentTime);
        compressor.connect(ctx.destination);

        const playStep = (freq: number, startSec: number, durSec: number, peak: number) => {
          const t0 = ctx.currentTime + startSec;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, t0);
          gain.gain.setValueAtTime(0.0008, t0);
          gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0008, t0 + durSec);
          osc.connect(gain);
          gain.connect(compressor);
          osc.start(t0);
          osc.stop(t0 + durSec + 0.03);
        };

        // Pulse 1: 660Hz -> 495Hz -> 330Hz
        playStep(660, 0.0, 0.14, 0.48);
        playStep(495, 0.13, 0.14, 0.5);
        playStep(330, 0.26, 0.24, 0.55);

        // Pulse 2: firm double-pulse echo
        playStep(660, 0.58, 0.14, 0.48);
        playStep(495, 0.71, 0.14, 0.5);
        playStep(330, 0.84, 0.34, 0.58);
      } catch {
        // Ignore scheduling errors on restricted audio contexts
      }
    });
    triggerAlertVibration([180, 70, 180, 70, 240]);
  } catch {
    // Audio blocked/unavailable: fail safely
  }
}

export function playDutySound(status: 'ON' | 'OFF' | 'NEW_ORDER'): void {
  if (status === 'OFF') {
    playDutyOffRingtone();
    return;
  }
  try {
    withUnlockedAudio((ctx) => {
      try {
        const now = ctx.currentTime;
        if (status === 'ON') {
          // Ascending two-note chime: C5 (523.25 Hz) -> G5 (783.99 Hz)
          scheduleBellNote(ctx, 523.25, now + 0.0, 0.24, 0.32, 'triangle', true);
          scheduleBellNote(ctx, 783.99, now + 0.16, 0.4, 0.36, 'triangle', true);
        } else {
          scheduleBellNote(ctx, 987.77, now + 0.0, 0.16, 0.22, 'triangle', true);
          scheduleBellNote(ctx, 1318.51, now + 0.15, 0.24, 0.24, 'triangle', true);
        }
      } catch {
        // Ignore scheduling errors on restricted audio contexts
      }
    });
    triggerAlertVibration(status === 'ON' ? [100, 50, 140] : [200, 80, 200]);
  } catch {
    // Audio blocked/unavailable: fail safely
  }
}

export function playTripSound(status: 'START' | 'COMPLETE'): void {
  try {
    withUnlockedAudio((ctx) => {
      const playTone = (
        freq: number,
        startSec: number,
        durationSec: number,
        type: OscillatorType,
        gainPeak: number
      ) => {
        const now = ctx.currentTime + startSec;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + durationSec + 0.03);
      };

      if (status === 'START') {
        // Strong ascending triple-tone / fanfare for verified OTP & Trip Start
        playTone(523.25, 0.0, 0.16, 'sawtooth', 0.24);
        playTone(659.25, 0.14, 0.18, 'triangle', 0.36);
        playTone(783.99, 0.28, 0.22, 'triangle', 0.4);
        playTone(1046.5, 0.44, 0.38, 'triangle', 0.44);
      } else {
        // Crisp, joyful success chime for Trip Complete / Delivered
        playTone(659.25, 0.0, 0.18, 'triangle', 0.3);
        playTone(880.0, 0.14, 0.2, 'triangle', 0.34);
        playTone(1046.5, 0.28, 0.26, 'sine', 0.38);
        playTone(1318.51, 0.42, 0.46, 'triangle', 0.4);
        playTone(1046.5, 0.42, 0.42, 'sine', 0.16);
      }
    });
    triggerAlertVibration(
      status === 'START' ? [120, 45, 120, 45, 220] : [140, 60, 260]
    );
  } catch {
    // Audio blocked/unavailable: fail safely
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
