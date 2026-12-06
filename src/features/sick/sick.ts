// "I'm sick" switch (Dec 6, 2026). Design: claude/sick-spec.md (project).
// While it's on, the app eases off: check-ins don't nag, Move suggests rest, the body map
// doesn't count sick days toward "neglected", food lines go easy, and Trends' Worth noticing
// leaves sick days out. Help text is from CDC, in the app's own words.
import type { DailyLog, SickDay, SickLevel, SickSymptom, UserSettings } from '../../data';
import type { SourceId } from '../../content/sources';

export const SYMPTOM_LABELS: Record<SickSymptom, string> = {
  cold: 'Cold or stuffy',
  fever: 'Fever',
  stomach: 'Stomach bug',
  headache: 'Headache',
  aches: 'Body aches',
  wiped: 'Wiped out',
  other: 'Other',
};
export const LEVELS: SickLevel[] = ['mild', 'moderate', 'bad'];

export const isSick = (s: Pick<UserSettings, 'sickSince'> | undefined | null) => !!s?.sickSince;

const dayNum = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86_400_000;
};

/** Day 1 is the day the switch went on. */
export const sickDayNumber = (since: string, today: string) => Math.max(1, Math.round(dayNum(today) - dayNum(since)) + 1);

/** Dates that were sick days (from the logs). */
export const sickDates = (logs: Pick<DailyLog, 'date' | 'sick'>[]) => new Set(logs.filter((l) => !!l.sick).map((l) => l.date));

/** The morning prompt: sick switch is on, it's a later day, and today isn't filled in yet. */
export const needsStillSick = (since: string, today: string, todaySick: SickDay | null) => !!since && today > since && !todaySick;

/** Most recent sick day before today, for "Yesterday: ..." */
export function lastSickDay(logs: Pick<DailyLog, 'date' | 'sick'>[], today: string): { date: string; sick: SickDay } | null {
  const prev = logs.filter((l) => l.sick && l.date < today).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  return prev?.sick ? { date: prev.date, sick: prev.sick } : null;
}

export function sickSummary(s: SickDay): string {
  const parts = s.symptoms.map((x) => SYMPTOM_LABELS[x].toLowerCase());
  if (s.level) parts.push(s.level);
  return parts.length ? parts.join(', ') : 'no details';
}

export const emptySick = (): SickDay => ({ symptoms: [], level: '', better: false });

/** Body map: days since an area was worked, not counting sick days in between. */
export function minusSickDays(days: number | null, today: string, sick: Set<string>): number | null {
  if (days === null || !sick.size) return days;
  let skip = 0;
  // Count sick dates within the last `days` days (today back to the day after the workout).
  const t = dayNum(today);
  for (const s of sick) {
    const ago = t - dayNum(s);
    if (ago >= 0 && ago < days) skip++;
  }
  // Never drop below 3 ("ready"), so being sick doesn't make an area look freshly worked.
  return Math.max(Math.min(days, 3), days - skip);
}

// ---------- What helps (CDC) ----------

export const WHAT_HELPS: string[] = [
  'Rest. Your body is doing the work.',
  'Drink plenty of fluids, and keep sipping if your stomach is off.',
  'A clean humidifier or cool-mist vaporizer can ease a stuffy nose.',
  'Saline nose spray or drops.',
  'Breathe in steam from a hot shower or a bowl of hot water.',
  'Throat lozenges or cough drops.',
  'A spoonful of honey for a cough.',
  "Over-the-counter medicines can take the edge off, but they don't cure it. Read the label and use as directed.",
];
export const CALL_A_DOCTOR: string[] = [
  'Trouble breathing or breathing fast',
  'Signs of dehydration',
  'A fever that lasts more than 4 days',
  'Symptoms that last more than 10 days without getting better',
  'Fever or cough that get better, then come back or get worse',
  'A long-term health condition getting worse',
  'Anything that feels severe or worries you',
];
export const GET_CARE_NOW: string[] = [
  'Hard time breathing or short of breath',
  "Chest or belly pain or pressure that won't let up",
  "Dizziness that won't go away, confusion, or hard to wake up",
  'A seizure',
  'Not peeing',
  'Severe muscle pain, or severe weakness or unsteadiness',
];
export const HELP_SOURCES: SourceId[] = ['cdc-cold', 'cdc-flu-signs'];

/** minusSickDays for every area at once. */
export function adjustForSick<K extends string>(days: Record<K, number | null>, today: string, sick: Set<string>): Record<K, number | null> {
  if (!sick.size) return days;
  return Object.fromEntries(Object.entries(days).map(([k, v]) => [k, minusSickDays(v as number | null, today, sick)])) as Record<K, number | null>;
}
