// Sets, reps and weight tracking (Dec 5, 2026). Design: claude/move-library-spec.md.
// - Optional per workout ("Track sets" toggle, remembered per workout on this phone).
// - Strength moves with a reps dose ("3 x 10", "2 x 8 each side") only. Timed holds and stretches stay check-off.
// - Weight (lb) for dumbbell and gym moves; reps only for bodyweight and band moves.
// - Fills in from last time. Nudge: two logs in a row at the same weight and reps, hitting the plan.
import type { LiftLog, MovementEntry } from '../../data';
import { getMove, type Move } from './library';

export type SetRow = LiftLog['sets'][number];

/** Planned sets and reps from a dose like "3 x 10" or "2 x 8 each side". null for timed holds. */
export function parseDose(dose: string): { sets: number; reps: number } | null {
  const m = /^(\d+)\s*x\s*(\d+)(?!\s*sec)\b/i.exec(dose.trim());
  if (!m || /sec/i.test(dose)) return null;
  return { sets: Number(m[1]), reps: Number(m[2]) };
}

export const usesWeight = (mv: Pick<Move, 'equipment'>) => mv.equipment === 'dumbbells' || mv.equipment === 'gym';
export const isTrackable = (mv: Move, dose = mv.dose) => mv.kind === 'strength' && parseDose(dose) !== null;

export interface LiftHistory {
  date: string;
  sets: SetRow[];
}

/** Every tracked log of a move, newest first. */
export function liftHistory(entries: MovementEntry[], moveId: string): LiftHistory[] {
  const out: LiftHistory[] = [];
  for (const e of entries) {
    for (const l of e.lifts ?? []) if (l.moveId === moveId) out.push({ date: e.date, sets: l.sets });
  }
  return out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

const topWeight = (sets: SetRow[]) => Math.max(0, ...sets.map((s) => s.weight ?? 0));
const minReps = (sets: SetRow[]) => Math.min(...sets.map((s) => s.reps));

/** Starting rows: last time's sets, or the plan with no weight yet. */
export function startingSets(mv: Move, dose: string, history: LiftHistory[]): SetRow[] {
  if (history[0]) return history[0].sets.map((s) => ({ ...s, weight: usesWeight(mv) ? s.weight : null }));
  const plan = parseDose(dose) ?? { sets: 3, reps: 10 };
  return Array.from({ length: plan.sets }, () => ({ reps: plan.reps, weight: null }));
}

/** "3 × 10 @ 25 lb", "10, 10, 8 reps", "3 × 12". */
export function setsLabel(sets: SetRow[]): string {
  const same = sets.every((s) => s.reps === sets[0].reps && s.weight === sets[0].weight);
  const w = sets[0].weight;
  if (same) return `${sets.length} × ${sets[0].reps}${w ? ` @ ${w} lb` : ''}`;
  const top = topWeight(sets);
  return `${sets.map((s) => s.reps).join(', ')} reps${top ? ` @ up to ${top} lb` : ''}`;
}

/**
 * Double progression: the last two logs were at the same weight and the same reps,
 * and every set hit the plan. Then it's time to push a little.
 */
export function progressNudge(mv: Move, dose: string, history: LiftHistory[]): string | null {
  const plan = parseDose(dose);
  const [a, b] = history;
  if (!plan || !a || !b) return null;
  const steady = topWeight(a.sets) === topWeight(b.sets) && minReps(a.sets) === minReps(b.sets);
  if (!steady || minReps(a.sets) < plan.reps) return null;
  return usesWeight(mv)
    ? 'You hit every set twice in a row. Try 2 more reps or +5 lb this time.'
    : 'You hit every set twice in a row. Try 2 more reps this time.';
}

export interface StrongerRow {
  moveId: string;
  name: string;
  logs: number;
  first: string;
  latest: string;
  /** up = more weight, or more reps at the same weight. */
  dir: 'up' | 'same' | 'down';
}

/** Trends: each move tracked 3+ times in the window, first vs latest. Improved first. */
export function gettingStronger(entries: MovementEntry[], today: string, days = 90): StrongerRow[] {
  const [y, m, d] = today.split('-').map(Number);
  const start = new Date(y, m - 1, d - days + 1);
  const startKey = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
  const recent = entries.filter((e) => e.date >= startKey && e.date <= today);
  const ids = new Set(recent.flatMap((e) => (e.lifts ?? []).map((l) => l.moveId)));
  const rows: StrongerRow[] = [];
  for (const id of ids) {
    const h = liftHistory(recent, id);
    if (h.length < 3) continue;
    const first = h[h.length - 1].sets;
    const latest = h[0].sets;
    const score = (sets: SetRow[]) => [topWeight(sets), Math.max(...sets.map((s) => s.reps))] as const;
    const [fw, fr] = score(first);
    const [lw, lr] = score(latest);
    const dir = lw > fw || (lw === fw && lr > fr) ? 'up' : lw === fw && lr === fr ? 'same' : 'down';
    const show = (w: number, r: number) => (w ? `${w} lb × ${r}` : `${r} reps`);
    rows.push({ moveId: id, name: getMove(id)?.name ?? id, logs: h.length, first: show(fw, fr), latest: show(lw, lr), dir });
  }
  const order = { up: 0, same: 1, down: 2 };
  return rows.sort((a, b) => order[a.dir] - order[b.dir] || b.logs - a.logs);
}

// ---------- "Track sets" toggle, remembered per workout on this phone ----------
const KEY = 'bbd.trackSets';
export function isTracking(workoutId: string): boolean {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]).includes(workoutId);
  } catch {
    return false;
  }
}
export function setTracking(workoutId: string, on: boolean): void {
  try {
    const list = new Set(JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]);
    if (on) list.add(workoutId);
    else list.delete(workoutId);
    localStorage.setItem(KEY, JSON.stringify([...list]));
  } catch {
    // Storage blocked: the toggle just won't be remembered.
  }
}
