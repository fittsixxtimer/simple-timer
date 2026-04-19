// Simple Web Audio API beep generator - no external assets required
let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    try {
      audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (e) {
      return null;
    }
  }
  return audioCtx;
}

export function unlockAudio() {
  const ctx = getCtx();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume();
  }
}

export function beep(frequency = 880, duration = 0.15, volume = 0.25, type: OscillatorType = 'sine') {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.05);
}

export function beepHigh() {
  beep(1200, 0.18, 0.28, 'triangle');
}

export function beepLow() {
  beep(440, 0.2, 0.25, 'sine');
}

export function beepCountdown() {
  beep(660, 0.12, 0.22, 'square');
}

export function beepFinish() {
  beep(880, 0.15, 0.3, 'triangle');
  setTimeout(() => beep(1100, 0.15, 0.3, 'triangle'), 150);
  setTimeout(() => beep(1400, 0.3, 0.3, 'triangle'), 300);
}
