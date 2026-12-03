// Move tab: "For you today". Reads the body map, bloat, and mood and
// suggests a day level and a routine, with plain reasons why.
import type { BodyCheckIn, DayLevel, Rating, ZoneId } from '../../data';
import { ZONES, todaysFocus } from '../bodymap';
import { ROUTINES, type Routine } from './library';

export interface MoveContext {
  /** Today's body check-ins by zone. */
  checkIns: Partial<Record<ZoneId, BodyCheckIn>>;
  /** Days since each zone was worked (null = not in the last month). */
  days: Record<ZoneId, number | null>;
  bloat: Rating | null;
  mood: Rating | null;
}

export interface Suggestion {
  level: DayLevel;
  routine: Routine;
  reasons: string[];
}

const hurts = (c?: BodyCheckIn) => !!c && (!!c.feel.pain || Object.values(c.feel).includes('bad'));

/**
 * Level: middle by default, floor on a rough day (low mood, a lot of bloat,
 * or pain somewhere). Ceiling is never suggested; gym days are your call.
 * Routine: stiff or sore areas get a mobility routine; areas not worked in
 * a while get a strength routine; anything that hurts is skipped. With
 * nothing to go on, hips first.
 */
export function suggest(ctx: MoveContext): Suggestion {
  const reasons: string[] = [];
  const focus = todaysFocus(ctx.days, ctx.checkIns);
  const hurting = (Object.keys(ctx.checkIns) as ZoneId[]).filter((z) => hurts(ctx.checkIns[z]));

  let level: DayLevel = 1;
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
    reasons.push(`${list(hurting)} ${hurting.length === 1 ? 'hurts' : 'hurt'} today, so skipping ${hurting.length === 1 ? 'it' : 'them'}`);
  }

  const score = (r: Routine) => {
    if (r.zones.some((z) => hurting.includes(z))) return -100;
    let n = 0;
    if (r.focus === 'mobility') n += 3 * r.zones.filter((z) => focus.stretch.includes(z)).length;
    if (r.focus === 'strength') {
      n += 2 * r.zones.filter((z) => focus.train.includes(z)).length;
      n -= 2 * r.zones.filter((z) => focus.rest.includes(z)).length;
    }
    if (level === 0 && r.focus === 'mobility') n += 1;
    return n;
  };
  // ROUTINES order breaks ties, so hips come first.
  const routine = ROUTINES.reduce((best, r) => (score(r) > score(best) ? r : best), ROUTINES[0]);

  const stiff = routine.zones.filter((z) => focus.stretch.includes(z));
  if (stiff.length) reasons.unshift(`${list(stiff)} ${stiff.length === 1 ? 'feels' : 'feel'} stiff or sore`);
  if (routine.focus === 'strength') {
    const stale = routine.zones.filter((z) => focus.train.includes(z));
    for (const z of stale.slice(0, 2)) {
      const d = ctx.days[z];
      reasons.unshift(d === null ? `${ZONES[z]}: not worked in a while` : `${ZONES[z]}: ${d} days since worked`);
    }
  }
  if (reasons.length === 0) reasons.push('Hips and shoulders first');
  return { level, routine, reasons };
}

function list(zones: ZoneId[]): string {
  const names = zones.map((z) => ZONES[z]);
  return names.length <= 2 ? names.join(' and ') : `${names.slice(0, -1).join(', ')}, and ${names.at(-1)}`;
}
