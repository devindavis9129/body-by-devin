// Movement: plain rules for the Today card (no storage, easy to test).
import type { BodyPartId, MovementEntry, MovementType, ZoneId } from '../../data';
import { BODY_PART_ZONE } from './bodyParts';

/** Minutes go up and down by this much. */
export const MINUTES_STEP = 5;
export const DEFAULT_MINUTES = 20;

export const TYPE_LABELS: Record<MovementType, string> = {
  cardio: 'Cardio',
  weights: 'Weights',
  stretch: 'Stretch',
};

/** Built-in cardio picks. Chores count toward movement minutes. */
export const CARDIO_PICKS = ['Walk', 'Run', 'Bike', 'Chores'] as const;

const key = (s: string) => s.trim().toLowerCase();

/** Built-in picks, then the ones added through Other (no repeats). */
export function cardioPicks(custom: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of [...CARDIO_PICKS, ...custom]) {
    const t = p.trim();
    if (t && !seen.has(key(t))) {
      seen.add(key(t));
      out.push(t);
    }
  }
  return out;
}

/**
 * The name to save for a cardio entry typed through Other. If it matches a
 * pick that already exists (any capitalization), that pick's spelling is used.
 */
export function matchPick(typed: string, picks: string[]): string {
  const t = typed.trim().replace(/\s+/g, ' ');
  return picks.find((p) => key(p) === key(t)) ?? t;
}

/** The custom list after adding a new name (unchanged if it's already a pick). */
export function withCustomPick(custom: string[], name: string): string[] {
  const t = name.trim();
  if (!t || cardioPicks(custom).some((p) => key(p) === key(t))) return custom;
  return [...custom, t];
}

export interface Draft {
  type: MovementType;
  /** Cardio: the pick chosen, or 'Other'. */
  activity: string | null;
  /** Cardio + Other: what was typed. */
  otherText: string;
  minutes: number;
  bodyParts: BodyPartId[];
}

/** What's missing before Add can save, or null when it's ready. */
export function draftProblem(d: Draft): string | null {
  if (!(d.minutes > 0)) return 'Add some minutes first.';
  if (d.type === 'cardio') {
    if (!d.activity) return 'Pick what kind of cardio.';
    if (d.activity === 'Other' && !d.otherText.trim()) return 'Type what it was.';
    return null;
  }
  return d.bodyParts.length === 0 ? 'Pick at least one body part.' : null;
}

export function totalMinutes(entries: Pick<MovementEntry, 'minutes'>[]): number {
  return entries.reduce((sum, e) => sum + e.minutes, 0);
}

/**
 * Cardio that counts as working body parts on the Body Map, at 20+ minutes.
 * Walks, chores, and names typed through Other don't count: good movement,
 * but not a real leg day.
 */
export const CARDIO_PARTS: Record<string, BodyPartId[]> = {
  run: ['quads', 'hamstrings', 'calves', 'glutes'],
  bike: ['quads', 'calves', 'glutes'],
  elliptical: ['quads', 'glutes', 'calves', 'biceps', 'triceps'],
};
export const CARDIO_MIN_MINUTES = 20;

/** Body parts a cardio entry counts for (empty when it doesn't count). */
export function cardioParts(e: Pick<MovementEntry, 'type' | 'activity' | 'minutes'>): BodyPartId[] {
  if (e.type !== 'cardio' || e.minutes < CARDIO_MIN_MINUTES) return [];
  return CARDIO_PARTS[e.activity.trim().toLowerCase()] ?? [];
}

/**
 * Body Map zones worked by a day's entries: weights, plus runs, bike rides,
 * and elliptical sessions of 20+ minutes. Stretching doesn't count as worked
 * (the map shows it on its own Stretched layer).
 */
export function workedZones(entries: Pick<MovementEntry, 'type' | 'bodyParts' | 'activity' | 'minutes'>[]): ZoneId[] {
  const zones = new Set<ZoneId>();
  for (const e of entries) {
    const parts = e.type === 'weights' ? e.bodyParts : cardioParts(e);
    parts.forEach((p) => zones.add(BODY_PART_ZONE[p]));
  }
  return [...zones];
}

/** The bold name on an entry's line: "Walk", "Basketball", "Weights", "Stretch". */
export function entryTitle(e: Pick<MovementEntry, 'type' | 'activity'>): string {
  return e.type === 'cardio' ? e.activity : TYPE_LABELS[e.type];
}
