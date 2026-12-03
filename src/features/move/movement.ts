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

/** Body Map zones worked by a day's weights entries. Stretching doesn't count as worked. */
export function workedZones(entries: Pick<MovementEntry, 'type' | 'bodyParts'>[]): ZoneId[] {
  const zones = new Set<ZoneId>();
  for (const e of entries) if (e.type === 'weights') e.bodyParts.forEach((p) => zones.add(BODY_PART_ZONE[p]));
  return [...zones];
}

/** The bold name on an entry's line: "Walk", "Basketball", "Weights", "Stretch". */
export function entryTitle(e: Pick<MovementEntry, 'type' | 'activity'>): string {
  return e.type === 'cardio' ? e.activity : TYPE_LABELS[e.type];
}
