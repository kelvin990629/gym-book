let audioCtx: AudioContext | null = null;

export function computeRemainingSeconds(
  endAtMs: number | null,
  nowMs: number = Date.now()
): number {
  if (!endAtMs) return 0;
  return Math.max(0, Math.ceil((endAtMs - nowMs) / 1000));
}

export function unlockAudioContext(): void {
  try {
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextCtor) return;
    if (!audioCtx) {
      audioCtx = new AudioContextCtor();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
  } catch {
    // Ignore audio errors on restricted browsers
  }
}

export function playRestCompleteChime(): void {
  try {
    unlockAudioContext();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;
    const freqs = [880, 1174.66]; // A5 -> D6 clean chime
    freqs.forEach((freq, idx) => {
      if (!audioCtx) return;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.22, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.25);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.26);
    });
  } catch {
    // Ignore audio errors on restricted browsers
  }

  try {
    if ('vibrate' in navigator) {
      navigator.vibrate([120, 80, 160]);
    }
  } catch {
    // Ignore vibration unsupported
  }
}

export interface WakeLockController {
  release: () => Promise<void>;
}

export async function requestScreenWakeLock(): Promise<WakeLockController | null> {
  try {
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };
    if (!nav.wakeLock) return null;
    const sentinel = await nav.wakeLock.request('screen');
    return {
      release: async () => {
        try {
          await sentinel.release();
        } catch {
          // ignore
        }
      },
    };
  } catch {
    return null;
  }
}
