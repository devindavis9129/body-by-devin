// Trends: movement. Plain rules (no storage, easy to test).
// Worked areas come from the same records the body map uses; stretched areas
// from stretch entries. Runner rules reuse the Move tab's loadCheck().
import type { MovementEntry, MovementType, RunEffort, RunSession, RunSoreSpot, WorkoutRecord, ZoneId } from '../../data';
import { ZONES, ZONE_IDS, daysSinceWorked } from '../bodymap/logic';
import { BODY_PART_ZONE } from '../move/bodyParts';
import { loadCheck } from '../move/runner';
import type { RangeDays } from './feelPatterns';
import { daysBefore } from './foodPatterns';

/** US activity guideline: 150 minutes of moderate activity a week. */
export const WEEKLY_GOAL = 150;
/** An area counts as stale after this many days without being worked or stretched. */
export const STALE_DAYS = 7;

type Entry = Pick<MovementEntry, 'date' | 'type' | 'minutes' | 'bodyParts'>;
const TYPES: MovementType[] = ['cardio', 'weights', 'stretch'];

export interface MinuteBar {
  /** First day the bar covers (a single day on the 7-day view). */
  start: string;
  end: string;
  byType: Record<MovementType, number>;
  total: number;
}

function bar(entries: Entry[], start: string, end: string): MinuteBar {
  const byType = { cardio: 0, weights: 0, stretch: 0 } as Record<MovementType, number>;
  for (const e of entries) if (e.date >= start && e.date <= end) byType[e.type] += e.minutes;
  return { start, end, byType, total: TYPES.reduce((s, t) => s + byType[t], 0) };
}

/**
 * Minutes as bars, oldest first. 7 days: one bar per day. 30 / 90 days: one bar per
 * 7-day stretch ending today (4 and 13 bars), so every bar is a full week.
 */
export function minuteBars(entries: Entry[], today: string, range: RangeDays): MinuteBar[] {
  if (range === 7) return Array.from({ length: 7 }, (_, i) => daysBefore(today, 6 - i)).map((d) => bar(entries, d, d));
  const weeks = range === 30 ? 4 : 13;
  return Array.from({ length: weeks }, (_, i) => {
    const end = daysBefore(today, (weeks - 1 - i) * 7);
    return bar(entries, daysBefore(end, 6), end);
  });
}

/** Minutes in the last 7 days, today included. */
export function weekMinutes(entries: Entry[], today: string): number {
  return bar(entries, daysBefore(today, 6), today).total;
}

export interface StaleZone {
  zone: ZoneId;
  label: string;
  /** Days since last worked or stretched, whichever is more recent. null = not in the logs at all. */
  days: number | null;
}

/**
 * Areas not worked or stretched in STALE_DAYS or more, longest first. Areas never
 * logged only count once the logs go back at least STALE_DAYS, so a brand-new
 * app doesn't flag the whole body.
 */
export function staleZones(workouts: Pick<WorkoutRecord, 'date' | 'zones'>[], entries: Entry[], today: string): StaleZone[] {
  const stretches = entries
    .filter((e) => e.type === 'stretch')
    .map((e) => ({ date: e.date, zones: [...new Set(e.bodyParts.map((p) => BODY_PART_ZONE[p]))] }));
  const worked = daysSinceWorked(workouts, today);
  const stretched = daysSinceWorked(stretches, today);
  const dates = [...workouts.map((w) => w.date), ...entries.map((e) => e.date)].filter((d) => d <= today);
  const oldest = dates.length ? dates.reduce((a, b) => (a < b ? a : b)) : null;
  const longEnough = oldest !== null && oldest <= daysBefore(today, STALE_DAYS);

  return ZONE_IDS.map((zone) => {
    const w = worked[zone];
    const s = stretched[zone];
    const days = w == null ? s : s == null ? w : Math.min(w, s);
    return { zone, label: ZONES[zone], days };
  })
    .filter((z) => (z.days == null ? longEnough : z.days >= STALE_DAYS))
    .sort((a, b) => (b.days ?? Infinity) - (a.days ?? Infinity));
}

export interface RunnerView {
  week: number;
  runs: number;
  /** Runs per week over the range. */
  perWeek: number;
  effort: Record<RunEffort, number>;
  sore: { spot: RunSoreSpot; count: number }[];
  /** "Easing up might be smart" notes from the Move tab's rules. */
  notes: string[];
}

/** Runner summary for the range. null when the plan hasn't started and nothing's logged. */
export function runnerView(
  sessions: RunSession[],
  runner: { week: number } | null,
  today: string,
  range: RangeDays,
): RunnerView | null {
  if (!runner && sessions.length === 0) return null;
  const inRange = sessions.filter((s) => s.date <= today && s.date > daysBefore(today, range));
  const effort: Record<RunEffort, number> = { easy: 0, okay: 0, hard: 0 };
  const sore = new Map<RunSoreSpot, number>();
  for (const s of inRange) {
    effort[s.effort]++;
    for (const spot of s.sore) sore.set(spot, (sore.get(spot) ?? 0) + 1);
  }
  // loadCheck wants newest first, which is how the data layer lists them.
  const newestFirst = [...sessions].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return {
    week: runner?.week ?? Math.max(1, ...sessions.map((s) => s.week)),
    runs: inRange.length,
    perWeek: Math.round((inRange.length / range) * 7 * 10) / 10,
    effort,
    sore: [...sore].map(([spot, count]) => ({ spot, count })).sort((a, b) => b.count - a.count),
    notes: loadCheck(newestFirst, today).notes,
  };
}

/** Summary lines for the top card. */
export function moveHeadlines(stale: StaleZone[], minutes: number): { text: string; kind: 'off' | 'good' }[] {
  const out: { text: string; kind: 'off' | 'good' }[] = [];
  if (stale.length) {
    const names = stale.slice(0, 2).map((z) => z.label);
    const days = stale[0].days;
    const subject = names.length === 2 ? `${names[0]} and ${names[1].toLowerCase()}` : names[0];
    const verb = names.length === 2 ? "haven't" : "hasn't";
    out.push({
      text: days == null ? `${subject} ${verb} been worked or stretched yet.` : `${subject} ${verb} been worked or stretched in ${days}+ days.`,
      kind: 'off',
    });
  }
  out.push(
    minutes >= WEEKLY_GOAL
      ? { text: `${minutes} minutes moved this week. Past the 150 goal.`, kind: 'good' }
      : { text: `${minutes} of 150 minutes moved this week.`, kind: 'off' },
  );
  return out;
}
