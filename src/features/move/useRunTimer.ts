// Runner timer. Time is worked out from the clock, not counted tick by tick,
// so it stays right if the phone was locked for a bit.
import { useCallback, useEffect, useRef, useState } from 'react';
import { cue, keepAwake, unlockAudio } from './cues';
import { phaseAt, phaseLabel, totalSeconds, type Phase, type RunMode } from './runner';
import { sendRunCues, type RunCue } from '../reminders';
import type { RunClock } from './activeRun';

const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;

/** Every switch still to come, as clock times, for lock-screen buzzes. */
export function upcomingCues(phases: Phase[], mode: RunMode, elapsed: number, now: number): RunCue[] {
  const cues: RunCue[] = [];
  let boundary = 0;
  for (let i = 0; i < phases.length; i++) {
    if (boundary > elapsed + 0.5 && i > 0) {
      cues.push({ at: now + (boundary - elapsed) * 1000, title: phaseLabel(phases[i].kind, mode), body: `For ${mmss(phases[i].seconds)}` });
    }
    boundary += phases[i].seconds;
  }
  cues.push({ at: now + (boundary - elapsed) * 1000, title: 'Done. Nice work.', body: 'Open the app to log how it felt.' });
  return cues;
}

export type TimerStatus = 'ready' | 'running' | 'paused' | 'done';

/** Pick up a run the phone closed in the background (Dec 10). */
export interface TimerRestore { status: Exclude<TimerStatus, 'ready'>; clock: RunClock }

export function useRunTimer(phases: Phase[], mode: RunMode, voice: boolean, restore?: TimerRestore | null) {
  const [status, setStatus] = useState<TimerStatus>(restore?.status ?? 'ready');
  const [now, setNow] = useState(() => Date.now());
  /** When it started, when it was paused, and how long it's been paused in all (ms). */
  const [clock, setClock] = useState<RunClock>(restore?.clock ?? { startedAt: 0, pausedAt: 0, pausedTotal: 0 });
  // Coming back mid-run: don't replay the cue for the phase you're already in.
  const lastIndex = useRef(
    restore?.status === 'running' ? phaseAt(phases, ((Date.now() - restore.clock.startedAt - restore.clock.pausedTotal) / 1000)).index : -1,
  );
  const release = useRef<(() => void) | null>(null);
  const total = totalSeconds(phases);

  const elapsedAt = useCallback(
    (t: number) => {
      if (status === 'ready') return 0;
      const end = status === 'paused' || status === 'done' ? clock.pausedAt : t;
      return Math.min(total, Math.max(0, (end - clock.startedAt - clock.pausedTotal) / 1000));
    },
    [status, total, clock],
  );
  const elapsed = elapsedAt(now);
  const at = phaseAt(phases, elapsed);

  // Tick while running; cue at each switch; finish at the end.
  useEffect(() => {
    if (status !== 'running') return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      const pos = phaseAt(phases, elapsedAt(t));
      if (pos.done) {
        cue('done', 'Done. Nice work.', voice);
        setClock((c) => ({ ...c, pausedAt: t }));
        setStatus('done');
        return;
      }
      if (pos.index !== lastIndex.current) {
        lastIndex.current = pos.index;
        const kind = phases[pos.index].kind;
        cue(kind, phaseLabel(kind, mode), voice);
      }
    }, 250);
    return () => clearInterval(id);
  }, [status, phases, mode, voice, elapsedAt]);

  // Lock-screen buzzes (when Phone buzzes are on): send the rest of the run while it's
  // running, clear them on pause, end, or leaving the screen. Skip changes the clock, so it resends.
  useEffect(() => {
    if (status !== 'running') return;
    const t = Date.now();
    sendRunCues(upcomingCues(phases, mode, elapsedAt(t), t));
    return () => sendRunCues([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, clock.startedAt, clock.pausedTotal, phases, mode]);

  // Keep the screen awake only while running.
  useEffect(() => {
    if (status !== 'running') return;
    let cancelled = false;
    void keepAwake().then((r) => {
      if (cancelled) r();
      else release.current = r;
    });
    return () => {
      cancelled = true;
      release.current?.();
      release.current = null;
    };
  }, [status]);

  const start = () => {
    unlockAudio();
    const t = Date.now();
    setClock({ startedAt: t, pausedAt: 0, pausedTotal: 0 });
    lastIndex.current = 0;
    setNow(t);
    setStatus('running');
    cue(phases[0].kind, phaseLabel(phases[0].kind, mode), voice);
  };
  const pause = () => {
    setClock((c) => ({ ...c, pausedAt: Date.now() }));
    setStatus('paused');
  };
  const resume = () => {
    unlockAudio();
    const t = Date.now();
    setClock((c) => ({ ...c, pausedTotal: c.pausedTotal + (t - c.pausedAt) }));
    setNow(t);
    setStatus('running');
  };
  /** Jump to the start of the next phase. */
  const skip = () => {
    const next = phases.slice(0, at.index + 1).reduce((s, p) => s + p.seconds, 0);
    const shift = (next - elapsed) * 1000;
    setClock((c) => ({ ...c, startedAt: c.startedAt - shift }));
    setNow(Date.now());
  };
  const finish = () => {
    if (status === 'running') setClock((c) => ({ ...c, pausedAt: Date.now() }));
    setStatus('done');
  };

  return { status, clock, elapsed, total, index: at.index, left: at.left, start, pause, resume, skip, finish };
}
