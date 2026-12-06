// Move tab: "For you today". Reads the body map, bloat, and mood and
// suggests a day level and goals for a fresh workout, with plain reasons why.
import type { BodyCheckIn, BodyPartId, DayLevel, Rating, ZoneId } from '../../data';
import { ZONES, stretchStatus, todaysFocus } from '../bodymap';
import { BODY_PART_ZONE } from './bodyParts';
import type { Goal } from './builder';

export interface MoveContext {
  /** Today's body check-ins by zone. */
  checkIns: Partial<Record<ZoneId, BodyCheckIn>>;
  /** Days since each zone was worked (null = not in the last month). */
  days: Record<ZoneId, number | null>;
  bloat: Rating | null;
  mood: Rating | null;
  /** Days since each zone was stretched (null = not in the last month). Optional. */
  stretchDays?: Record<ZoneId, number | null>;
  /** "I'm sick" is on: rest or very gentle only. */
  sick?: boolean;
}

export interface Suggestion {
  level: DayLevel;
  goals: Goal[];
  /** Body parts in areas that hurt today; the builder leaves them out. */
  avoid: BodyPartId[];
  reasons: string[];
}

/** Body parts in each Body Map zone, main ones first. */
export const ZONE_PARTS = Object.entries(BODY_PART_ZONE).reduce(
  (acc, [part, zone]) => {
    (acc[zone] ??= []).push(part as BodyPartId);
    return acc;
  },
  {} as Record<ZoneId, BodyPartId[]>,
);

const hurts = (c?: BodyCheckIn) => !!c && (!!c.feel.pain || Object.values(c.feel).includes('bad'));

/**
 * Level: middle by default, floor on a rough day (low mood, a lot of bloat,
 * or pain somewhere). Ceiling is never suggested; gym days are your call.
 * Goals: loosen up whatever feels stiff or sore, build strength where it's
 * been a while (up to 2 areas), and leave out anything that hurts. With
 * nothing to go on: loosen up hips and shoulders.
 */
export function suggest(ctx: MoveContext): Suggestion {
  const reasons: string[] = [];
  const focus = todaysFocus(ctx.days, ctx.checkIns);
  const hurting = (Object.keys(ctx.checkIns) as ZoneId[]).filter((z) => hurts(ctx.checkIns[z]));

  let level: DayLevel = 1;
  if (ctx.sick) {
    level = 0;
    reasons.push("You're sick, so rest is the plan. If you move, keep it very gentle");
  }
  if (ctx.mood !== null && ctx.mood <= 2) {
    level = 0;
    reasons.push('Mood is low, so keeping it gentle');
  }
  if (ctx.bloat !== null && ctx.bloat >= 4) {
    level = 0;
    reasons.push('Bloat is high, so keeping it gentle');
  }
  if (hurting.length > 0) {
    level = 0;
    reasons.push(`${list(hurting)} ${hurting.length === 1 ? 'hurts' : 'hurt'} today, so leaving ${hurting.length === 1 ? 'it' : 'them'} out`);
  }

  const goals: Goal[] = [];
  const stiff = focus.stretch.filter((z) => !hurting.includes(z));
  // Not stretched in 5+ days (up to 2 areas, hips and shoulders first).
  const STRETCH_FIRST: ZoneId[] = ['hips', 'shoulders', 'back', 'hamstrings', 'glutes', 'quads', 'calves', 'neck', 'chest', 'core', 'arms'];
  const due = ctx.stretchDays
    ? STRETCH_FIRST.filter((z) => stretchStatus(ctx.stretchDays![z]) === 'due' && !hurting.includes(z) && !stiff.includes(z)).slice(0, 2)
    : [];
  if (stiff.length || due.length) {
    goals.push({ kind: 'loosen', parts: [...stiff, ...due].flatMap((z) => ZONE_PARTS[z]).slice(0, 4) });
    if (stiff.length) reasons.unshift(`${list(stiff)} ${stiff.length === 1 ? 'feels' : 'feel'} stiff or sore`);
    for (const z of due) reasons.push(`${ZONES[z]}: ${ctx.stretchDays![z]} days since stretched`);
  }
  const stale = focus.train.filter((z) => !hurting.includes(z)).slice(0, 2);
  if (stale.length && level > 0) {
    goals.push({ kind: 'strength', parts: stale.flatMap((z) => ZONE_PARTS[z]).slice(0, 4) });
    for (const z of stale) {
      const d = ctx.days[z];
      reasons.push(d === null ? `${ZONES[z]}: not worked in a while` : `${ZONES[z]}: ${d} days since worked`);
    }
  }
  if (goals.length === 0) {
    goals.push({ kind: 'loosen', parts: ['hips', 'shoulders'] });
    reasons.push('Hips and shoulders first');
  }
  return { level, goals, avoid: hurting.flatMap((z) => ZONE_PARTS[z]), reasons };
}

function list(zones: ZoneId[]): string {
  const names = zones.map((z) => ZONES[z]);
  return names.length <= 2 ? names.join(' and ') : `${names.slice(0, -1).join(', ')}, and ${names.at(-1)}`;
}
