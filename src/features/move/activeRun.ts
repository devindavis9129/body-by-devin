// The run in progress, kept on the phone (Dec 10, 2026). Phones close apps that sit in
// the background, so the timer saves its clock here and picks back up when you reopen.
// Time comes from the clock, so the minutes you were away still count.
import type { TimerStatus } from './useRunTimer';

const KEY = 'bbd.activeRun';
/** Older than this, it's a leftover, not a run in progress. */
const MAX_AGE_MS = 4 * 60 * 60 * 1000;

export interface RunClock { startedAt: number; pausedAt: number; pausedTotal: number }
export interface ActiveRun {
  /** The timer screen's address, e.g. /move/run/go?week=2&session=1&mode=run */
  url: string;
  status: Exclude<TimerStatus, 'ready'>;
  clock: RunClock;
  voice: boolean;
}

export function loadActiveRun(now = Date.now()): ActiveRun | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const run = JSON.parse(raw) as ActiveRun;
    if (!run?.url || !run.clock?.startedAt || now - run.clock.startedAt > MAX_AGE_MS) {
      localStorage.removeItem(KEY);
      return null;
    }
    return run;
  } catch {
    return null;
  }
}

export function saveActiveRun(run: ActiveRun) {
  try {
    localStorage.setItem(KEY, JSON.stringify(run));
  } catch {
    // Storage blocked: the run still works, it just can't come back after a close.
  }
}

export function clearActiveRun() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
