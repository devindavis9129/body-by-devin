// Sleep goal: the rules. Pure functions only. Design: claude/sleep-spec.md (project).
// Facts come from CDC ("About Sleep"), AASM ("Healthy Sleep Habits") and CDC NIOSH; see src/content/sources.ts.
import type { DailyLog, MealEntry, SleepFactor } from '../../data';
import type { SourceId } from '../../content/sources';
import { daysBefore } from '../trends/foodPatterns';

// ---------- Hours ----------

const toMin = (hm: string) => {
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + m;
};

/** Hours between bedtime and wake time, crossing midnight. null if either is missing. Rounded to 0.25 h. */
export function hoursSlept(bedtime: string, wakeTime: string): number | null {
  if (!bedtime || !wakeTime) return null;
  let mins = toMin(wakeTime) - toMin(bedtime);
  if (mins <= 0) mins += 24 * 60;
  return Math.round((mins / 60) * 4) / 4;
}

/** 7.25 -> "7 h 15 m". */
export function formatHours(h: number): string {
  const whole = Math.floor(h);
  const m = Math.round((h - whole) * 60);
  return m ? `${whole} h ${m} m` : `${whole} h`;
}

/** The night's sleep is logged when there are times, hours, or a sleep score. */
export const sleepLogged = (l: Pick<DailyLog, 'bedtime' | 'wakeTime' | 'sleepHours' | 'feel'>) =>
  !!(l.bedtime && l.wakeTime) || l.sleepHours !== null || !!l.feel?.sleep;

/** Bedtime to aim for: wake-by minus the target. '' without a wake-by time. */
export function targetBedtime(wakeBy: string, targetHours: number): string {
  if (!wakeBy) return '';
  let mins = toMin(wakeBy) - Math.round(targetHours * 60);
  mins = ((mins % 1440) + 1440) % 1440;
  return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
}

/** Wind-down reminder time: target bedtime minus the lead time. */
export function windDownTime(wakeBy: string, targetHours: number, leadMin: number): string {
  const bed = targetBedtime(wakeBy, targetHours);
  if (!bed || !leadMin) return '';
  const mins = (((toMin(bed) - leadMin) % 1440) + 1440) % 1440;
  return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
}

// ---------- What might have affected it ----------

export const FACTOR_LABELS: Record<SleepFactor, string> = {
  caffeine: 'Caffeine late',
  alcohol: 'Alcohol',
  screens: 'Screens in bed',
  'ate-late': 'Ate late',
  stressed: 'Stressed',
  pain: 'Pain',
  'woke-up': 'Woke up a lot',
};

/** For Trends: "Nights with late caffeine". */
export const FACTOR_NOUNS: Record<SleepFactor, string> = {
  caffeine: 'late caffeine',
  alcohol: 'alcohol in the evening',
  screens: 'screens in bed',
  'ate-late': 'eating late',
  stressed: 'going to bed stressed',
  pain: 'pain at night',
  'woke-up': 'waking up a lot',
};

const localHour = (iso: string) => new Date(iso).getHours();

/**
 * From the Food log, so you don't tap it twice: caffeine at 2 pm or later (or at dinner),
 * and alcohol in the evening (5 pm or later, or at dinner) on the day before you woke up.
 */
export function foodFactors(meals: Pick<MealEntry, 'date' | 'slot' | 'tags' | 'createdAt'>[], wakeDate: string): SleepFactor[] {
  const dayBefore = daysBefore(wakeDate, 1);
  const prev = meals.filter((m) => m.date === dayBefore && Array.isArray(m.tags));
  const out: SleepFactor[] = [];
  if (prev.some((m) => m.tags.includes('caffeine') && (m.slot === 'dinner' || localHour(m.createdAt) >= 14))) out.push('caffeine');
  if (prev.some((m) => m.tags.includes('alcohol') && (m.slot === 'dinner' || localHour(m.createdAt) >= 17))) out.push('alcohol');
  return out;
}

/** Tapped factors plus the ones from the Food log. */
export function allFactors(log: Pick<DailyLog, 'sleepFactors' | 'date'>, meals: Parameters<typeof foodFactors>[0]): SleepFactor[] {
  return [...new Set([...(log.sleepFactors ?? []), ...foodFactors(meals, log.date)])];
}

// ---------- Have you tried? ----------

export interface SleepTip {
  id: string;
  title: string;
  body: string;
  /** Shown first when one of these was picked last night. */
  for: SleepFactor[];
  sources: SourceId[];
  /** Optional in-app link, e.g. a Mind skill. */
  link?: { to: string; label: string };
}

// Written in the app's own words from CDC and AASM (read only; paraphrase and link).
export const SLEEP_TIPS: SleepTip[] = [
  {
    id: 'wake-same',
    title: 'Get up at the same time every day',
    body: 'Weekends and days off too. A steady wake time helps set your body clock, and a steady bedtime follows.',
    for: [],
    sources: ['aasm-sleep', 'cdc-sleep'],
  },
  {
    id: 'caffeine',
    title: 'No caffeine in the afternoon or evening',
    body: 'Make coffee, energy drinks and soda a morning thing. Late caffeine can keep you up.',
    for: ['caffeine'],
    sources: ['cdc-sleep', 'aasm-sleep'],
  },
  {
    id: 'alcohol',
    title: 'Skip alcohol close to bed',
    body: 'A drink close to bedtime can get in the way of good, steady sleep.',
    for: ['alcohol', 'woke-up'],
    sources: ['cdc-sleep', 'aasm-sleep'],
  },
  {
    id: 'screens',
    title: 'Screens off at least 30 minutes before bed',
    body: 'Dim the lights in the evening too. Charging the phone outside the bedroom makes it easier.',
    for: ['screens'],
    sources: ['aasm-sleep', 'cdc-sleep'],
  },
  {
    id: 'meals',
    title: 'Keep big meals away from bedtime',
    body: "If you're hungry late, go with a light snack instead of a full plate.",
    for: ['ate-late'],
    sources: ['cdc-sleep', 'aasm-sleep'],
  },
  {
    id: 'routine',
    title: 'Give yourself a wind-down hour',
    body: 'Same calm routine each night: lights low, something quiet, a slow breathing exercise. It tells your body sleep is coming.',
    for: ['stressed', 'screens'],
    sources: ['aasm-sleep'],
    link: { to: '/mind/s/lx', label: 'Try Long-exhale breathing' },
  },
  {
    id: 'get-up',
    title: "Can't sleep? Get up after about 20 minutes",
    body: "Go somewhere dim, do something quiet with no screens, and come back when you're sleepy. Lying there frustrated can make bed feel like a place for worrying.",
    for: ['stressed', 'woke-up'],
    sources: ['aasm-sleep'],
  },
  {
    id: 'bed-for-sleep',
    title: 'Bed is for sleep',
    body: "Head to bed when you're actually sleepy, and keep work, scrolling and TV out of it.",
    for: ['screens', 'stressed'],
    sources: ['aasm-sleep'],
  },
  {
    id: 'room',
    title: 'Cool, dark and quiet',
    body: 'Set the room up for sleep: cooler temperature, blackout or a sleep mask, and earplugs or a fan for noise.',
    for: ['woke-up'],
    sources: ['cdc-sleep', 'aasm-sleep'],
  },
  {
    id: 'fluids',
    title: 'Drink less right before bed',
    body: 'Get your water in earlier in the day so you are not up for the bathroom.',
    for: ['woke-up'],
    sources: ['aasm-sleep'],
  },
  {
    id: 'move',
    title: 'Move during the day',
    body: 'Being active during the day helps you fall asleep at night. Try to finish workouts a few hours before bed.',
    for: ['stressed'],
    sources: ['cdc-sleep', 'aasm-sleep', 'cdc-niosh-sleep'],
  },
  {
    id: 'light',
    title: 'Get bright light in the morning',
    body: 'Time outside early in the day, even when it is cloudy, helps set your body clock.',
    for: [],
    sources: ['cdc-niosh-sleep'],
  },
  {
    id: 'stress-scan',
    title: 'Mind racing at bedtime?',
    body: 'Something calming as part of your wind-down, like a body scan, can help you settle before lights out.',
    for: ['stressed'],
    sources: ['aasm-sleep'],
    link: { to: '/mind/s/bs', label: 'Try a Body scan' },
  },
];

/** Tips that match last night's factors first, then the rest. Pain gets its own doctor line in the card. */
export function tipsFor(factors: SleepFactor[]): { matched: SleepTip[]; rest: SleepTip[] } {
  const matched = SLEEP_TIPS.filter((t) => t.for.some((f) => factors.includes(f)));
  return { matched, rest: SLEEP_TIPS.filter((t) => !matched.includes(t)) };
}

// ---------- Trends ----------

export interface SleepView {
  nights: number;
  avgHours: number | null;
  hitTarget: number;
  withHours: number;
  /** Typical spread of wake times in minutes (median distance from the median). null under 4 nights. */
  wakeSpreadMin: number | null;
  /** How often each factor came up on rough nights (sleep 1 to 2) vs all nights. */
  factors: { factor: SleepFactor; rough: number; all: number }[];
}

export function sleepView(
  logs: Pick<DailyLog, 'date' | 'bedtime' | 'wakeTime' | 'sleepHours' | 'feel' | 'sleepFactors'>[],
  meals: Parameters<typeof foodFactors>[0],
  today: string,
  range: number,
  target: number,
): SleepView {
  const start = daysBefore(today, range);
  const nights = logs.filter((l) => l.date > start && l.date <= today && sleepLogged(l));
  const hours = nights.map((l) => l.sleepHours).filter((h): h is number => h !== null);
  const wakes = nights.filter((l) => /^\d\d:\d\d$/.test(l.wakeTime ?? '')).map((l) => toMin(l.wakeTime));
  const median = (xs: number[]) => {
    const s = [...xs].sort((a, b) => a - b);
    const mid = Math.floor(s.length / 2);
    return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
  };
  let wakeSpreadMin: number | null = null;
  if (wakes.length >= 4) {
    const med = median(wakes);
    wakeSpreadMin = Math.round(median(wakes.map((w) => Math.abs(w - med))));
  }
  const counts = new Map<SleepFactor, { rough: number; all: number }>();
  for (const l of nights) {
    const rough = !!l.feel?.sleep && l.feel.sleep <= 2;
    for (const f of allFactors(l, meals)) {
      const c = counts.get(f) ?? { rough: 0, all: 0 };
      c.all++;
      if (rough) c.rough++;
      counts.set(f, c);
    }
  }
  return {
    nights: nights.length,
    avgHours: hours.length ? Math.round((hours.reduce((a, b) => a + b, 0) / hours.length) * 10) / 10 : null,
    hitTarget: hours.filter((h) => h >= target).length,
    withHours: hours.length,
    wakeSpreadMin,
    factors: [...counts].map(([factor, c]) => ({ factor, ...c })).sort((a, b) => b.rough - a.rough || b.all - a.all),
  };
}

/** Plain words for wake-time steadiness. */
export function steadyLine(spreadMin: number | null): string | null {
  if (spreadMin === null) return null;
  if (spreadMin <= 30) return `Steady: your wake time usually lands within about ${spreadMin} minutes. Nice.`;
  const h = Math.floor(spreadMin / 60);
  const m = spreadMin % 60;
  const amt = h ? `${h} h${m ? ` ${m} m` : ''}` : `${m} minutes`;
  return `Your wake time usually swings about ${amt}. A steadier wake time is one of the best sleep fixes.`;
}
