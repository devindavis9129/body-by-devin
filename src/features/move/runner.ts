// Runner: a walk-to-run plan that ends at 30 minutes of running without
// stopping. Written in-house, pacing checked against NHS Couch to 5K and the
// HHS guidelines' "start low and go slow." Plain rules, easy to test.
import type { RunEffort, RunSession, RunSoreSpot } from '../../data';
import type { Citation } from '../../content/types';

export const RUNNER_CITATION: Citation = { sourceIds: ['nhs-c25k', 'hhs-pag'] };
export const PLAN_WEEKS = 9;
export const RUNS_PER_WEEK = 3;
const WARM_UP = 5 * 60;
const COOL_DOWN = 5 * 60;

export type PhaseKind = 'warmup' | 'run' | 'walk' | 'cooldown';
export interface Phase {
  kind: PhaseKind;
  seconds: number;
}
export type RunMode = 'run' | 'elliptical';

const run = (min: number): Phase => ({ kind: 'run', seconds: Math.round(min * 60) });
const walk = (min: number): Phase => ({ kind: 'walk', seconds: Math.round(min * 60) });
const repeat = (n: number, ...p: Phase[]): Phase[] => Array.from({ length: n }, () => p).flat();
const same = (p: Phase[]): [Phase[], Phase[], Phase[]] => [p, p, p];

/**
 * The middle part of each session (between the 5-minute warm-up and
 * cool-down walks), 3 sessions per week. To tweak, change the minutes here.
 */
export const PLAN: [Phase[], Phase[], Phase[]][] = [
  // Week 1: 1 min run, 1.5 min walk, 8 times
  same(repeat(8, run(1), walk(1.5))),
  // Week 2: 1.5 min run, 2 min walk, 6 times
  same(repeat(6, run(1.5), walk(2))),
  // Week 3
  same(repeat(2, run(1.5), walk(1.5), run(3), walk(3))),
  // Week 4
  same([run(3), walk(1.5), run(5), walk(2.5), run(3), walk(1.5), run(5)]),
  // Week 5
  [repeat(3, run(6), walk(3)), [run(9), walk(3), run(9)], [run(10), walk(3), run(10)]],
  // Week 6
  [[run(10), walk(3), run(10)], [run(15), walk(3), run(8)], [run(18), walk(2), run(5)]],
  // Week 7
  [[run(20)], [run(22)], [run(24)]],
  // Week 8
  [[run(25)], [run(26)], [run(28)]],
  // Week 9
  [[run(28)], [run(29)], [run(30)]],
];

/** Every phase of a session, warm-up and cool-down included. */
export function sessionPhases(week: number, session: number): Phase[] {
  const w = PLAN[clampWeek(week) - 1];
  const main = w[Math.min(RUNS_PER_WEEK, Math.max(1, session)) - 1];
  return [{ kind: 'warmup', seconds: WARM_UP }, ...main, { kind: 'cooldown', seconds: COOL_DOWN }];
}

export const clampWeek = (w: number) => Math.min(PLAN_WEEKS, Math.max(1, Math.round(w)));
export const totalSeconds = (phases: Phase[]) => phases.reduce((s, p) => s + p.seconds, 0);
export const runSeconds = (phases: Phase[]) => phases.filter((p) => p.kind === 'run').reduce((s, p) => s + p.seconds, 0);

/** What to call each phase, on foot or on the elliptical. */
export function phaseLabel(kind: PhaseKind, mode: RunMode): string {
  if (mode === 'elliptical') {
    return { warmup: 'Easy warm-up', run: 'Push', walk: 'Easy', cooldown: 'Easy cool-down' }[kind];
  }
  return { warmup: 'Warm-up walk', run: 'Run', walk: 'Walk', cooldown: 'Cool-down walk' }[kind];
}

const fmtMin = (sec: number) => {
  const m = sec / 60;
  return Number.isInteger(m) ? `${m} min` : `${m.toFixed(1).replace(/\.0$/, '')} min`;
};

/** A short line like "Run 1 min, walk 1.5 min, 8 times" or "Run 20 min". */
export function describeSession(week: number, session: number, mode: RunMode = 'run'): string {
  const main = PLAN[clampWeek(week) - 1][session - 1];
  const say = (p: Phase) => `${phaseLabel(p.kind, mode).toLowerCase()} ${fmtMin(p.seconds)}`;
  // Find a repeating block, e.g. [run, walk] x 8.
  for (let size = 1; size <= main.length / 2; size++) {
    if (main.length % size) continue;
    const block = main.slice(0, size);
    const times = main.length / size;
    const repeats = main.every((p, i) => p.kind === block[i % size].kind && p.seconds === block[i % size].seconds);
    if (repeats && times > 1) return cap(`${block.map(say).join(', ')}, ${times} times`);
  }
  return cap(main.map(say).join(', '));
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Where a moment in the session falls: which phase, and seconds left in it. */
export function phaseAt(phases: Phase[], elapsed: number): { index: number; left: number; done: boolean } {
  let t = 0;
  for (let i = 0; i < phases.length; i++) {
    t += phases[i].seconds;
    if (elapsed < t) return { index: i, left: t - elapsed, done: false };
  }
  return { index: phases.length - 1, left: 0, done: true };
}

// ---------- Progress through the plan ----------

export interface WeekStatus {
  week: number;
  /** Plan sessions (1 to 3) done since this week started. */
  done: number[];
  /** The next plan session to do, or null when all 3 are done. */
  next: number | null;
  hardCount: number;
  /** When the week is done: move on, or repeat it because it felt hard. */
  advice: 'move-on' | 'repeat' | null;
}

export function weekStatus(sessions: RunSession[], runner: { week: number; since: string }): WeekStatus {
  const mine = sessions.filter((s) => s.week === runner.week && s.session !== null && s.date >= runner.since);
  const done = [...new Set(mine.filter((s) => s.completed).map((s) => s.session!))].sort();
  const next = [1, 2, 3].find((n) => !done.includes(n)) ?? null;
  const hardCount = mine.filter((s) => s.effort === 'hard' || !s.completed).length;
  return {
    week: runner.week,
    done,
    next,
    hardCount,
    advice: next === null ? (hardCount >= 2 ? 'repeat' : 'move-on') : null,
  };
}

/** The session an optional extra run repeats: an easier one you've already done. */
export function extraRunFor(status: WeekStatus): { week: number; session: number } {
  if (status.done.length > 0) return { week: status.week, session: status.done[0] };
  if (status.week > 1) return { week: status.week - 1, session: RUNS_PER_WEEK };
  return { week: 1, session: 1 };
}

// ---------- Too much running? ----------

export interface LoadCheck {
  /** Heads-ups to show, in plain words. */
  notes: string[];
  /** True when the elliptical is worth suggesting today. */
  suggestElliptical: boolean;
}

const daysBetween = (a: string, b: string) => {
  const [x, y] = [a, b].map((s) => {
    const [yy, mm, dd] = s.split('-').map(Number);
    return Date.UTC(yy, mm - 1, dd);
  });
  return Math.round((y - x) / 86400000);
};

/**
 * Looks at the last week of runs. Flags 5 or more runs in 7 days, 2 hard
 * runs in a row, a run yesterday (rest days help), and soreness from the
 * last run. Suggests the elliptical when knees are sore.
 */
export function loadCheck(sessions: RunSession[], today: string, kneesSoreToday = false): LoadCheck {
  const notes: string[] = [];
  const week = sessions.filter((s) => {
    const d = daysBetween(s.date, today);
    return d >= 0 && d < 7;
  });
  if (week.length >= 5) notes.push(`${week.length} runs in the last 7 days. That's a lot; a rest day or two would help.`);
  const [last, prev] = sessions;
  if (last && prev && last.effort === 'hard' && prev.effort === 'hard') {
    notes.push('Your last 2 runs felt hard. Think about repeating this week or taking an extra rest day.');
  }
  if (last && daysBetween(last.date, today) === 1) notes.push('You ran yesterday. The plan works best with a rest day between runs.');
  const lastSore: RunSoreSpot[] = last && daysBetween(last.date, today) <= 2 ? last.sore : [];
  if (lastSore.length) notes.push(`Sore after your last run: ${lastSore.join(', ')}. Go easy, and stop if it hurts.`);
  const suggestElliptical = kneesSoreToday || lastSore.includes('knees');
  if (suggestElliptical) notes.push('Knees are sore. The elliptical is easier on them today.');
  return { notes, suggestElliptical };
}

export const EFFORTS: { id: RunEffort; label: string }[] = [
  { id: 'easy', label: 'Easy' },
  { id: 'okay', label: 'Okay' },
  { id: 'hard', label: 'Hard' },
];
export const SORE_SPOTS: { id: RunSoreSpot; label: string }[] = [
  { id: 'knees', label: 'Knees' },
  { id: 'shins', label: 'Shins' },
  { id: 'calves', label: 'Calves' },
  { id: 'feet', label: 'Feet' },
  { id: 'hips', label: 'Hips' },
  { id: 'back', label: 'Back' },
];
