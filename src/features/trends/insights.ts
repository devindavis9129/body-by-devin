// Trends: Worth noticing. Compares days you did something against days you didn't,
// and flags a clear gap in how you felt. Patterns, not proof.
// Always looks back 90 days (Devin, Dec 5): it needs a lot of days to mean anything.
import type {
  DailyLog,
  FeelItemId,
  FoodTag,
  MealEntry,
  MindSession,
  MovementEntry,
  Rating,
  RunSession,
  WaterDay,
} from '../../data';
import { latest } from '../feel-better/feel';
import { feelItem } from '../feel-better/items';
import { TAG_LABELS } from '../food/food';
import { bucket } from './feelPatterns';
import { daysBefore } from './foodPatterns';
import { SLEEP_FACTOR_IDS } from '../../data';
import { allFactors, FACTOR_NOUNS, sleepLogged } from '../sleep/sleep';

export const INSIGHT_DAYS = 90;
/** Days needed on each side (with and without). */
export const MIN_EACH = 4;
/** How far apart the rough rates need to be (0.3 = 30 points). */
export const MIN_GAP = 0.3;
/** Chronic pain (Dec 8, 2026): how far apart the 0 to 10 averages need to be. */
export const MIN_PAIN_GAP = 1.5;
/** A high-pain day, for "Days your X was 7+". */
export const HIGH_PAIN = 7;

export interface Insight {
  text: string;
  /** off = goes with feeling worse, good = goes with feeling better. */
  kind: 'off' | 'good';
  /** Rough-rate gap, 0 to 1. Bigger = stronger. */
  gap: number;
  /** Days behind it (smaller side). */
  days: number;
  key: string;
}

interface Inputs {
  logs: (Pick<DailyLog, 'date' | 'feel' | 'gutTags' | 'feelUpdates' | 'mood' | 'stiffness' | 'bloat'> &
    Partial<Pick<DailyLog, 'bedtime' | 'wakeTime' | 'sleepHours' | 'sleepFactors' | 'sick' | 'chronic'>>)[];
  meals: (Pick<MealEntry, 'date' | 'tags' | 'portion'> & Partial<Pick<MealEntry, 'slot' | 'createdAt'>>)[];
  movement: Pick<MovementEntry, 'date' | 'type' | 'minutes'>[];
  runs: Pick<RunSession, 'date'>[];
  water: Pick<WaterDay, 'date' | 'entries'>[];
  /** Daily water goal in mL, or null when water isn't tracked. */
  waterGoalMl: number | null;
  mind: Pick<MindSession, 'date'>[];
  /** Movement counts as known on days with no entries only when movement is a goal or ever logged. */
  movementTracked: boolean;
  /** Sleep goal's hours target, or null when the goal is off. Added Dec 5, 2026. */
  sleepTarget?: number | null;
  /** Chronic pain spots (Ease chronic pain goal). Each becomes an outcome and a factor. */
  chronicSpots?: { id: string; label: string }[];
}

/** A thing you did (or not) on a day. undefined = not known that day, so it's left out. */
interface Factor {
  id: string;
  /** "dairy" -> "Days with dairy" / "The day after dairy". */
  noun: string;
  /** Sleep factors read "Nights with ..." (logged on the day you woke up). */
  night?: boolean;
  on: (date: string) => boolean | undefined;
  /** Which outcomes to check, and on which day: 0 = same day, 1 = next day. */
  checks: { item: FeelItemId; lag: 0 | 1 }[];
  /** Check chronic pain averages too, on these days. Default same day and next day. */
  painLags?: (0 | 1)[];
  /** Don't check pain (the pain factors themselves). */
  noPain?: boolean;
  /** Own wording instead of "Days with ..." / "The day after ...". */
  leads?: [string, string];
}

const FOOD_NOUN: Partial<Record<FoodTag, string>> = {
  fried: 'fried food',
  spicy: 'spicy food',
  processed: 'processed food',
  salty: 'salty food',
  gluten: 'bread or gluten',
  sugar: 'sugar or sweets',
  'onion-garlic': 'onion or garlic',
};

function buildFactors(x: Inputs): Factor[] {
  const mealsByDay = new Map<string, Pick<MealEntry, 'tags' | 'portion'>[]>();
  for (const m of x.meals) mealsByDay.set(m.date, [...(mealsByDay.get(m.date) ?? []), m]);
  const minutesByDay = new Map<string, number>();
  const stretchDays = new Set<string>();
  for (const e of x.movement) {
    minutesByDay.set(e.date, (minutesByDay.get(e.date) ?? 0) + e.minutes);
    if (e.type === 'stretch') stretchDays.add(e.date);
  }
  const runDays = new Set(x.runs.map((r) => r.date));
  const waterByDay = new Map(x.water.map((w) => [w.date, w.entries.reduce((s, e) => s + e.amountMl, 0)]));
  const mindDays = new Set(x.mind.map((m) => m.date));
  const sleepByDay = new Map<string, Rating>();
  for (const l of x.logs) {
    const s = latest(l).scores.sleep;
    if (s) sleepByDay.set(l.date, s);
  }

  const factors: Factor[] = [];
  const tags = new Set(x.meals.flatMap((m) => m.tags));
  for (const t of tags) {
    factors.push({
      id: `food:${t}`,
      noun: FOOD_NOUN[t] ?? TAG_LABELS[t].toLowerCase(),
      on: (d) => (mealsByDay.has(d) ? mealsByDay.get(d)!.some((m) => m.tags.includes(t)) : undefined),
      checks: [
        { item: 'gut', lag: 0 },
        { item: 'gut', lag: 1 },
        { item: 'energy', lag: 0 },
        { item: 'stiffness', lag: 1 },
      ],
    });
  }
  if (x.meals.some((m) => m.portion === 'big')) {
    factors.push({
      id: 'food:big',
      noun: 'a big meal',
      on: (d) => (mealsByDay.has(d) ? mealsByDay.get(d)!.some((m) => m.portion === 'big') : undefined),
      checks: [
        { item: 'gut', lag: 0 },
        { item: 'energy', lag: 0 },
        { item: 'sleep', lag: 1 },
      ],
    });
  }
  if (x.movementTracked) {
    factors.push({
      id: 'move:20',
      noun: '20+ minutes of movement',
      on: (d) => (minutesByDay.get(d) ?? 0) >= 20,
      checks: [
        { item: 'mood', lag: 0 },
        { item: 'stress', lag: 0 },
        { item: 'energy', lag: 1 },
        { item: 'stiffness', lag: 1 },
        { item: 'sleep', lag: 1 },
      ],
    });
    factors.push({
      id: 'move:stretch',
      noun: 'stretching',
      on: (d) => stretchDays.has(d),
      checks: [
        { item: 'stiffness', lag: 0 },
        { item: 'stiffness', lag: 1 },
      ],
    });
  }
  if (x.runs.length) {
    factors.push({
      id: 'move:run',
      noun: 'a run',
      on: (d) => runDays.has(d),
      checks: [
        { item: 'mood', lag: 0 },
        { item: 'energy', lag: 1 },
        { item: 'stiffness', lag: 1 },
      ],
    });
  }
  if (x.waterGoalMl) {
    const goal = x.waterGoalMl;
    factors.push({
      id: 'water:goal',
      noun: 'your water goal hit',
      on: (d) => (waterByDay.has(d) ? waterByDay.get(d)! >= goal : undefined),
      checks: [
        { item: 'gut', lag: 0 },
        { item: 'energy', lag: 0 },
        { item: 'focus', lag: 0 },
      ],
    });
  }
  if (sleepByDay.size) {
    factors.push({
      id: 'sleep:rough',
      noun: 'rough sleep',
      on: (d) => (sleepByDay.has(d) ? bucket('sleep', sleepByDay.get(d)!) === 'rough' : undefined),
      checks: (['energy', 'mood', 'stress', 'focus', 'motivation'] as FeelItemId[]).map((item) => ({ item, lag: 0 })),
    });
  }
  // Sleep goal (Dec 5, 2026): what got in the way, checked against that morning's sleep and the day after waking.
  const nightLogs = x.logs.filter((l) => sleepLogged({ bedtime: l.bedtime ?? '', wakeTime: l.wakeTime ?? '', sleepHours: l.sleepHours ?? null, feel: l.feel }));
  if (nightLogs.length) {
    const byDay = new Map(nightLogs.map((l) => [l.date, l]));
    const mealsFull = x.meals.map((m) => ({ date: m.date, tags: m.tags, slot: m.slot ?? 'snack', createdAt: m.createdAt ?? `${m.date}T12:00:00` }));
    for (const f of SLEEP_FACTOR_IDS) {
      factors.push({
        id: `sleep:${f}`,
        noun: FACTOR_NOUNS[f],
        night: true,
        on: (d) => {
          const l = byDay.get(d);
          return l ? allFactors({ date: d, sleepFactors: l.sleepFactors ?? [] }, mealsFull).includes(f) : undefined;
        },
        checks: [
          { item: 'sleep', lag: 0 },
          { item: 'energy', lag: 0 },
        ],
      });
    }
    if (x.sleepTarget) {
      const target = x.sleepTarget;
      factors.push({
        id: 'sleep:short',
        noun: `under ${target} hours of sleep`,
        night: true,
        on: (d) => {
          const h = byDay.get(d)?.sleepHours;
          return h === undefined || h === null ? undefined : h < target;
        },
        checks: (['energy', 'mood', 'stress', 'focus'] as FeelItemId[]).map((item) => ({ item, lag: 0 })),
      });
    }
  }
  if (x.mind.length) {
    // Next day only: skills get used on rough days, so same-day would just show that.
    factors.push({
      id: 'mind:skill',
      noun: 'using a coping skill',
      painLags: [1],
      on: (d) => mindDays.has(d),
      checks: [
        { item: 'mood', lag: 1 },
        { item: 'stress', lag: 1 },
      ],
    });
  }
  // Chronic pain (Dec 8, 2026): a high-pain day as a factor, checked against how the rest of you felt.
  for (const spot of x.chronicSpots ?? []) {
    const painByDay = new Map<string, number>();
    for (const l of x.logs) {
      const p = l.chronic?.[spot.id]?.pain;
      if (p !== null && p !== undefined) painByDay.set(l.date, p);
    }
    if (!painByDay.size) continue;
    factors.push({
      id: `pain:${spot.id}`,
      noun: `${spot.label.toLowerCase()} pain at ${HIGH_PAIN}+`,
      leads: [`Days your ${spot.label.toLowerCase()} was ${HIGH_PAIN}+`, `The day after your ${spot.label.toLowerCase()} was ${HIGH_PAIN}+`],
      noPain: true,
      on: (d) => (painByDay.has(d) ? painByDay.get(d)! >= HIGH_PAIN : undefined),
      checks: [
        { item: 'mood', lag: 0 },
        { item: 'stress', lag: 0 },
        { item: 'energy', lag: 0 },
        { item: 'sleep', lag: 1 },
      ],
    });
  }
  return factors;
}

/** All patterns in the last 90 days, strongest first. */
export function findInsights(x: Inputs, today: string): Insight[] {
  const start = daysBefore(today, INSIGHT_DAYS);
  const scoresByDay = new Map<string, Partial<Record<FeelItemId, Rating>>>();
  // Sick days ("I'm sick") are left out, both as the outcome day and as the choice day (Dec 6, 2026).
  const sick = new Set(x.logs.filter((l) => l.sick).map((l) => l.date));
  for (const l of x.logs) if (l.date > start && l.date <= today && !sick.has(l.date)) scoresByDay.set(l.date, latest(l).scores);
  const days = [...scoresByDay.keys()];

  const found = new Map<string, Insight>();
  for (const f of buildFactors(x)) {
    for (const { item, lag } of f.checks) {
      const withF = { n: 0, rough: 0 };
      const without = { n: 0, rough: 0 };
      for (const outcomeDay of days) {
        const score = scoresByDay.get(outcomeDay)![item];
        if (!score) continue;
        const choiceDay = lag === 1 ? daysBefore(outcomeDay, 1) : outcomeDay;
        if (sick.has(choiceDay)) continue;
        const on = f.on(choiceDay);
        if (on === undefined) continue;
        const side = on ? withF : without;
        side.n++;
        if (bucket(item, score) === 'rough') side.rough++;
      }
      if (withF.n < MIN_EACH || without.n < MIN_EACH) continue;
      const diff = withF.rough / withF.n - without.rough / without.n;
      if (Math.abs(diff) < MIN_GAP) continue;

      const name = feelItem(item).name;
      const lead = f.leads ? f.leads[lag] : lag === 1 ? `The day after ${f.noun}` : f.night ? `Nights with ${f.noun}` : `Days with ${f.noun}`;
      const text = `${lead}, ${name} was rough ${withF.rough} of ${withF.n} times. Otherwise, ${without.rough} of ${without.n}.`;
      const insight: Insight = {
        text,
        kind: diff > 0 ? 'off' : 'good',
        gap: Math.abs(diff),
        days: Math.min(withF.n, without.n),
        key: `${f.id}>${item}`,
      };
      // Same thing, same feeling, both same day and next day: keep the stronger one.
      const prev = found.get(insight.key);
      if (!prev || score(insight) > score(prev)) found.set(insight.key, insight);
    }
    // Chronic pain as the outcome: compare 0 to 10 averages (Dec 8, 2026).
    if (f.noPain) continue;
    for (const spot of x.chronicSpots ?? []) {
      for (const lag of f.painLags ?? [0, 1]) {
        const withF: number[] = [];
        const without: number[] = [];
        for (const l of x.logs) {
          const pain = l.chronic?.[spot.id]?.pain;
          if (pain === null || pain === undefined || l.date <= start || l.date > today || sick.has(l.date)) continue;
          const choiceDay = lag === 1 ? daysBefore(l.date, 1) : l.date;
          if (sick.has(choiceDay)) continue;
          const on = f.on(choiceDay);
          if (on === undefined) continue;
          (on ? withF : without).push(pain);
        }
        if (withF.length < MIN_EACH || without.length < MIN_EACH) continue;
        const a = mean(withF);
        const b = mean(without);
        if (Math.abs(a - b) < MIN_PAIN_GAP) continue;
        const lead = f.leads ? f.leads[lag] : lag === 1 ? `The day after ${f.noun}` : f.night ? `Nights with ${f.noun}` : `Days with ${f.noun}`;
        const insight: Insight = {
          text: `${lead}, your ${spot.label.toLowerCase()} averaged ${fmt(a)} out of 10. Otherwise, ${fmt(b)}.`,
          kind: a > b ? 'off' : 'good',
          // A 1.5 point gap ranks like a 30-point rough-rate gap.
          gap: Math.min(1, Math.abs(a - b) / 5),
          days: Math.min(withF.length, without.length),
          key: `${f.id}>pain:${spot.id}`,
        };
        const prev = found.get(insight.key);
        if (!prev || score(insight) > score(prev)) found.set(insight.key, insight);
      }
    }
  }
  return [...found.values()].sort((a, b) => score(b) - score(a));
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const fmt = (n: number) => String(Math.round(n * 10) / 10);

/** Bigger gaps backed by more days rank higher. */
const score = (i: Insight) => i.gap * Math.sqrt(i.days);
