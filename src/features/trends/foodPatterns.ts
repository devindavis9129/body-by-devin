// Trends: food patterns. Plain rules (no storage, easy to test).
// Reads meals from the Food card. Patterns, not proof: one meal has many things in it.
import type { FoodTag, MealEntry, MealFeel, Portion } from '../../data';
import { toISODate, parseISODate } from '../../lib/dates';
import { CULPRIT_TAGS, FEEL_LABELS, PORTION_LABELS, TAG_LABELS, feltOff } from '../food/food';

/** A pattern needs at least this many rated meals with the thing in it. */
export const MIN_MEALS = 3;
/** Below this many, it's labeled an early read. */
export const SOLID_MEALS = 6;
/** How far back patterns look. */
export const PATTERN_DAYS = 30;

type Meal = Pick<MealEntry, 'date' | 'tags' | 'portion' | 'proteinGrams' | 'feel'>;

export interface Pattern {
  /** "Bloated after 4 of 5 dairy meals" */
  text: string;
  /** off = felt off often, good = sat well often. */
  kind: 'off' | 'good';
  early: boolean;
  /** How many rated meals it's based on. */
  meals: number;
}

/** The date `days` before `date` (0 = same day). */
export function daysBefore(date: string, days: number): string {
  const d = parseISODate(date);
  d.setDate(d.getDate() - days);
  return toISODate(d);
}

const inWindow = (m: Meal, today: string, days: number) => m.date <= today && m.date > daysBefore(today, days);

/** The feeling that shows up most in these meals (other than Good). */
function topFeeling(meals: Meal[]): { feel: MealFeel; count: number } | null {
  const counts = new Map<MealFeel, number>();
  for (const m of meals) for (const f of m.feel ?? []) if (f !== 'good') counts.set(f, (counts.get(f) ?? 0) + 1);
  let best: { feel: MealFeel; count: number } | null = null;
  for (const [feel, count] of counts) if (!best || count > best.count) best = { feel, count };
  return best;
}

/**
 * Turn a group of meals into a pattern, or null if there isn't one.
 * Off: felt off in at least 60% (and 2+ meals). Good: felt good in 80% or more.
 */
function patternFor(group: Meal[], noun: string): Pattern | null {
  const rated = group.filter((m) => m.feel !== null);
  const n = rated.length;
  if (n < MIN_MEALS) return null;
  const off = rated.filter((m) => feltOff(m.feel));
  const early = n < SOLID_MEALS;
  if (off.length >= 2 && off.length / n >= 0.6) {
    const top = topFeeling(off)!;
    // If one feeling covers all the off meals, name it. Otherwise say "felt off".
    const lead = top.count === off.length ? FEEL_LABELS[top.feel] : 'Felt off';
    return { text: `${lead} after ${off.length} of ${n} ${noun}`, kind: 'off', early, meals: n };
  }
  if ((n - off.length) / n >= 0.8) return { text: `Felt good after ${n - off.length} of ${n} ${noun}`, kind: 'good', early, meals: n };
  return null;
}

const tagNoun = (t: FoodTag) => `${TAG_LABELS[t].toLowerCase()} meals`;

/** What-was-in-it patterns, worst first. */
export function tagPatterns(meals: Meal[], today: string): Pattern[] {
  const recent = meals.filter((m) => inWindow(m, today, PATTERN_DAYS));
  const tags = new Set(recent.flatMap((m) => m.tags));
  const out: Pattern[] = [];
  for (const t of tags) {
    const p = patternFor(recent.filter((m) => m.tags.includes(t)), tagNoun(t));
    if (p) out.push(p);
  }
  return sortPatterns(out);
}

/** Tags that have a "sitting rough" pattern right now. The Food tab uses these to steer recipes. */
export function roughTags(meals: Meal[], today: string): FoodTag[] {
  const recent = meals.filter((m) => inWindow(m, today, PATTERN_DAYS));
  const tags = new Set(recent.flatMap((m) => m.tags));
  return [...tags].filter((t) => patternFor(recent.filter((m) => m.tags.includes(t)), '')?.kind === 'off');
}

/** Portion patterns ("Felt off after 3 of 4 big meals"). */
export function portionPatterns(meals: Meal[], today: string): Pattern[] {
  const recent = meals.filter((m) => inWindow(m, today, PATTERN_DAYS));
  const out: Pattern[] = [];
  for (const p of ['big', 'regular', 'light'] as Portion[]) {
    const found = patternFor(recent.filter((m) => m.portion === p), `${PORTION_LABELS[p].toLowerCase()} meals`);
    if (found) out.push(found);
  }
  return sortPatterns(out);
}

/** Off patterns first, then by how many meals back them up. */
function sortPatterns(list: Pattern[]): Pattern[] {
  return list.sort((a, b) => (a.kind !== b.kind ? (a.kind === 'off' ? -1 : 1) : b.meals - a.meals));
}

/** Culprits that showed up most in the last 7 days, most first (top 5). */
export function topCulprits(meals: Meal[], today: string): { tag: FoodTag; label: string; count: number }[] {
  const week = meals.filter((m) => inWindow(m, today, 7));
  return CULPRIT_TAGS.map((tag) => ({ tag, label: TAG_LABELS[tag], count: week.filter((m) => m.tags.includes(tag)).length }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
}

export interface ProteinDay {
  date: string;
  meals: number;
  proteinMeals: number;
  /** Total grams logged that day (0 if none tracked). */
  grams: number;
}

/** The last 7 days, oldest first, with protein per day. */
export function proteinWeek(meals: Meal[], today: string): ProteinDay[] {
  return Array.from({ length: 7 }, (_, i) => {
    const date = daysBefore(today, 6 - i);
    const day = meals.filter((m) => m.date === date);
    return {
      date,
      meals: day.length,
      proteinMeals: day.filter((m) => m.tags.includes('protein')).length,
      grams: day.reduce((s, m) => s + (m.proteinGrams ?? 0), 0),
    };
  });
}

/** Meals in the pattern window still waiting on how they felt. */
export function unratedCount(meals: Meal[], today: string): number {
  return meals.filter((m) => inWindow(m, today, PATTERN_DAYS) && m.feel === null).length;
}
