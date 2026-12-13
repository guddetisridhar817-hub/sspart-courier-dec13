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

export function showBrowserNotification(title: string, body: string) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    try {
      new Notification(title, {
        body,
        icon: '/assets/aistudio/file_0000000068c88211a2fe9429e85bc7a7_a154461b.png',
      });
    } catch {
      // Ignore notification errors in restricted contexts
    }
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

export function playSoundEffect(kind: 'success' | 'alert' | 'notify' | 'login' | 'logout') {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  if (kind === 'success' || kind === 'login') {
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
  if (kind === 'logout') {
    [659.25, 523.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);
      gain.gain.setValueAtTime(0.001, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.09 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.18);
    });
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
