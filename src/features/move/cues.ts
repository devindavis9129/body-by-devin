// Runner cues: a beep, a buzz, and a spoken word at each switch.
// Browsers only allow sound after a tap, so call unlockAudio() from Start.
import type { PhaseKind } from './runner';

let ctx: AudioContext | null = null;

export function unlockAudio(): void {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    ctx = null;
  }
}

function beep(at: number, freq: number, length: number) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(0.4, at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + length + 0.05);
}

/** Two high beeps for "go hard", one low beep for "ease off", three for done. */
export function cue(kind: PhaseKind | 'done', words: string, voice: boolean): void {
  try {
    if (ctx) {
      const t = ctx.currentTime + 0.05;
      if (kind === 'run') {
        beep(t, 880, 0.18);
        beep(t + 0.25, 880, 0.18);
      } else if (kind === 'done') {
        [0, 0.25, 0.5].forEach((d) => beep(t + d, 660, 0.18));
      } else {
        beep(t, 440, 0.4);
      }
    }
    navigator.vibrate?.(kind === 'run' ? [200, 100, 200] : kind === 'done' ? [200, 100, 200, 100, 200] : [400]);
    if (voice && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(words));
    }
  } catch {
    // Cues are a nice extra; the timer keeps going without them.
  }
}

type WakeLockLike = { release: () => Promise<void> };

/** Keep the screen on while the timer runs. Returns a function that lets it sleep again. */
export async function keepAwake(): Promise<() => void> {
  let lock: WakeLockLike | null = null;
  const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<WakeLockLike> } };
  const grab = async () => {
    try {
      lock = (await nav.wakeLock?.request('screen')) ?? null;
    } catch {
      lock = null;
    }
  };
  const onVisible = () => {
    if (document.visibilityState === 'visible') void grab();
  };
  await grab();
  document.addEventListener('visibilitychange', onVisible);
  return () => {
    document.removeEventListener('visibilitychange', onVisible);
    void lock?.release().catch(() => {});
    lock = null;
  };
}
