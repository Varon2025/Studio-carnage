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

/** Tactile chime when a player locks their drawing ("J'AI FINI !") and grabs a token */
export function playTokenLockSound(enabled: boolean, tokenNumber: number): void {
  if (!enabled) return;
  const base = tokenNumber === 1 ? 659.25 : 587.33;
  playTone(base, 0.09, 'triangle', 0.1, 0);
  playTone(base * 1.25, 0.16, 'triangle', 0.11, 0.07);
}

/** High-energy game-show STOP! horn when the 2nd player finishes */
export function playStopBuzzer(enabled: boolean): void {
  if (!enabled) return;
  playTone(880, 0.11, 'sawtooth', 0.09, 0);
  playTone(622.25, 0.11, 'sawtooth', 0.09, 0.11);
  playTone(440, 0.34, 'square', 0.08, 0.22);
}

/** Joyful arpeggio when the Devineur guesses correctly */
export function playCorrectGuessSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(523.25, 0.09, 'triangle', 0.09, 0);
  playTone(659.25, 0.09, 'triangle', 0.09, 0.08);
  playTone(783.99, 0.11, 'triangle', 0.1, 0.16);
  playTone(1046.5, 0.28, 'triangle', 0.11, 0.25);
}

/** Short soft descending tone when a guess misses */
export function playMissedGuessSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(349.23, 0.11, 'sine', 0.07, 0);
  playTone(261.63, 0.18, 'sine', 0.07, 0.11);
}

/** Trigger crisp haptic feedback on smartphones during STOP! or token grab */
export function triggerHapticStop(): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate([140, 60, 200]);
    } catch {
      // Ignored on browsers without vibration permissions
    }
  }
}

export function triggerHapticTap(): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(35);
    } catch {
      // Ignored
    }
  }
}

