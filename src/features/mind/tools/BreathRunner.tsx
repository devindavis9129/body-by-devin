// The breathing circle: grows on In, pauses on Hold, shrinks on Out.
// Reused later by STOP, TIPP, alternate nostril, and 5-4-3-2-1.
import { useEffect, useRef, useState } from 'react';
import { CUE, WORD, ease, mmss, targetScale, type PaceId, type Phase } from '../breath';
import { buzz } from '../data';

const START = 0.42;

export function BreathRunner({
  phases,
  pace,
  label,
  totalMs,
  vibrate,
  onEnd,
}: {
  phases: Phase[];
  pace: PaceId;
  /** Shown at the top left, e.g. "Standard pace". */
  label: string;
  totalMs: number;
  vibrate: boolean;
  /** Called once: time spent, whether it ran to the end, and full breaths. */
  onEnd: (ms: number, completed: boolean, breaths: number) => void;
}) {
  const orb = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ word: WORD[phases[0].kind], cue: CUE[phases[0].kind], count: phases[0].seconds, left: totalMs / 1000 });
  const [paused, setPaused] = useState(false);
  const state = useRef({ i: 0, t: 0, total: 0, breaths: 0, scale: START, from: START, to: targetScale(phases[0].kind, pace, START), paused: false, done: false });
  const endRef = useRef(onEnd);
  useEffect(() => {
    endRef.current = onEnd;
  }, [onEnd]);

  useEffect(() => {
    const s = state.current;
    let raf = 0;
    let last = performance.now();
    buzz(vibrate);
    // Keep the screen on while breathing, where the phone allows it.
    let lock: { release: () => Promise<void> } | null = null;
    (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock
      ?.request('screen')
      .then((l) => (lock = l))
      .catch(() => {});

    const tick = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      if (!s.paused && !s.done) {
        s.t += dt;
        s.total += dt;
        let ph = phases[s.i];
        if (s.t >= ph.seconds * 1000) {
          if (ph.kind === 'out') s.breaths++;
          let n = s.i + 1;
          if (n >= phases.length) {
            n = 0;
            if (s.total >= totalMs) {
              s.done = true;
              endRef.current(s.total, true, s.breaths);
              return;
            }
          }
          s.scale = s.to;
          s.i = n;
          s.t = 0;
          s.from = s.scale;
          ph = phases[n];
          s.to = targetScale(ph.kind, pace, s.scale);
          buzz(vibrate);
        }
        const p = Math.min(1, s.t / (ph.seconds * 1000));
        s.scale = s.from + (s.to - s.from) * ease(p);
        if (orb.current) orb.current.style.transform = `scale(${s.scale.toFixed(4)})`;
        const count = Math.max(1, Math.ceil(ph.seconds - s.t / 1000));
        const left = (totalMs - s.total) / 1000;
        setView((v) =>
          v.word === WORD[ph.kind] && v.count === count && Math.ceil(v.left) === Math.ceil(left)
            ? v
            : { word: WORD[ph.kind], cue: CUE[ph.kind], count, left },
        );
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      void lock?.release().catch(() => {});
    };
  }, [phases, pace, totalMs, vibrate]);

  const togglePause = () => {
    state.current.paused = !state.current.paused;
    setPaused(state.current.paused);
  };
  const stop = () => {
    const s = state.current;
    if (s.done) return;
    s.done = true;
    endRef.current(s.total, false, s.breaths);
  };

  return (
    <section className="card mind-run" aria-live="polite">
      <div className="mind-run__top">
        <span>{label}</span>
        <span>{mmss(view.left)}</span>
      </div>
      <div className="mind-stage">
        <div className="mind-ring" />
        <div className="mind-orb" ref={orb} />
        <div className="mind-say">
          <b>{view.word}</b>
          <span>{view.count}</span>
        </div>
      </div>
      <p className="mind-cue">{paused ? 'Paused. Breathe however feels normal.' : view.cue}</p>
      <div className="mind-ctrl">
        <button type="button" className="btn" onClick={togglePause}>
          {paused ? 'Resume' : 'Pause'}
        </button>
        <button type="button" className="btn" onClick={stop}>
          I'm done
        </button>
      </div>
    </section>
  );
}
