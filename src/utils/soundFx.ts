let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextCtor =
    window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextCtor) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextCtor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'triangle',
  volume = 0.08,
  delay = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playDrawSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(392, 0.08, 'triangle', 0.07, 0);
  playTone(523.25, 0.09, 'triangle', 0.08, 0.06);
  playTone(659.25, 0.14, 'triangle', 0.09, 0.12);
}

export function playRerollSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(440, 0.06, 'sine', 0.06, 0);
  playTone(587.33, 0.09, 'triangle', 0.07, 0.05);
}

export function playCarnageAlertSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(523.25, 0.12, 'sawtooth', 0.05, 0);
  playTone(698.46, 0.12, 'sawtooth', 0.05, 0.13);
  playTone(880, 0.24, 'triangle', 0.08, 0.26);
}

export function playTimerTickSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(740, 0.045, 'sine', 0.04, 0);
}

export function playFinishSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(523.25, 0.14, 'triangle', 0.09, 0);
  playTone(659.25, 0.14, 'triangle', 0.09, 0.12);
  playTone(783.99, 0.14, 'triangle', 0.09, 0.24);
  playTone(1046.5, 0.35, 'triangle', 0.1, 0.36);
}
