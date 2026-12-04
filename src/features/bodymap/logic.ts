// Pure rules for the Body Map: no React, no storage. Easy to test and reuse.
import type { Citation } from '../../content/types';
import type {
  BodyCheckIn, Feeling, FollowUpKey, Level, TrainStatus, WorkoutRecord, ZoneId, ZoneStatus,
} from './types';

export const ZONES: Record<ZoneId, string> = {
  neck: 'Neck', shoulders: 'Shoulders', chest: 'Chest', arms: 'Arms', back: 'Back', core: 'Core',
  hips: 'Hips', glutes: 'Glutes', quads: 'Quads', hamstrings: 'Hamstrings', calves: 'Calves',
};
export const ZONE_IDS = Object.keys(ZONES) as ZoneId[];

// Draw order (later = on top).
export const FRONT: ZoneId[] = ['arms', 'quads', 'calves', 'chest', 'core', 'hips', 'shoulders', 'neck'];
export const BACK: ZoneId[] = ['arms', 'hamstrings', 'calves', 'back', 'glutes', 'shoulders', 'neck'];

export const STATUS_INFO: Record<ZoneStatus, { label: string; span?: string; color: string }> = {
  none:  { label: 'No data yet', color: 'var(--bm-none)' },
  rest:  { label: 'Resting', span: '1-2 days', color: 'var(--bm-rest)' },
  ready: { label: 'Ready', span: 'day 3', color: 'var(--bm-ready)' },
  heads: { label: 'Heads-up', span: 'day 4', color: 'var(--bm-heads)' },
  neg:   { label: 'Neglected', span: '5+ days', color: 'var(--bm-neg)' },
  hurt:  { label: 'Feeling off', span: 'check-in', color: 'var(--bm-hurt)' },
};

// ---------- Stretched layer ----------

/** How recently a zone was stretched: last 2 days, 3 to 4 days, 5+ days, or never logged. */
export type StretchStatus = 'fresh' | 'ok' | 'due' | 'none';

export const STRETCH_INFO: Record<StretchStatus, { label: string; span?: string; color: string }> = {
  fresh: { label: 'Stretched', span: '0-2 days', color: 'var(--bm-sfresh)' },
  ok: { label: 'Stretched', span: '3-4 days', color: 'var(--bm-sok)' },
  due: { label: 'Needs a stretch', span: '5+ days', color: 'var(--bm-sdue)' },
  none: { label: 'Not logged yet', color: 'var(--bm-none)' },
};

export function stretchStatus(days: number | null): StretchStatus {
  if (days == null) return 'none';
  if (days <= 2) return 'fresh';
  if (days <= 4) return 'ok';
  return 'due';
}

/** Hips and shoulders come first when listing what to stretch. */
const STRETCH_ORDER: ZoneId[] = ['hips', 'shoulders', 'back', 'hamstrings', 'glutes', 'quads', 'calves', 'neck', 'chest', 'core', 'arms'];
export const byStretchPriority = (a: ZoneId, b: ZoneId) => STRETCH_ORDER.indexOf(a) - STRETCH_ORDER.indexOf(b);

export const FEELINGS: Feeling[] = ['stiff', 'sore', 'pain'];
export const LEVELS: Level[] = ['mild', 'moderate', 'bad'];

export const FOLLOW_UPS: { key: FollowUpKey; q: string; options: string[] }[] = [
  { key: 'kind',  q: 'What does it feel like?', options: ['Achy or dull', 'Sharp or stabbing'] },
  { key: 'where', q: 'Where is it?', options: ['In the muscle', 'In or near a joint'] },
  { key: 'long',  q: 'How long has it been going on?', options: ['Today', '2 to 7 days', 'Over a week'] },
  { key: 'move',  q: 'Worse when you move it?', options: ['No', 'Yes'] },
  { key: 'nerve', q: 'Any swelling, numbness, or tingling?', options: ['No', 'Yes'] },
];

/** Local date as YYYY-MM-DD (never toISOString, which is UTC). */
export function localDay(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function dayDiff(from: string, to: string): number {
  const [a, b] = [from, to].map(s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); });
  return Math.round((b - a) / 86400000);
}

/** Days since each zone was last worked, or null if never. */
export function daysSinceWorked(
  workouts: Pick<WorkoutRecord, 'date' | 'zones'>[],
  today = localDay(),
): Record<ZoneId, number | null> {
  const out = Object.fromEntries(ZONE_IDS.map(z => [z, null])) as Record<ZoneId, number | null>;
  for (const w of workouts) {
    const d = dayDiff(w.date, today);
    if (d < 0) continue;
    for (const z of w.zones) if (out[z] == null || d < out[z]!) out[z] = d;
  }
  return out;
}

export function trainStatus(days: number | null): TrainStatus {
  if (days == null) return 'none';
  if (days <= 2) return 'rest';
  if (days === 3) return 'ready';
  if (days === 4) return 'heads';
  return 'neg';
}

export const hasFeeling = (c?: BodyCheckIn) => !!c && Object.keys(c.feel).length > 0;

/** Red ("feeling off") overrides the training color. */
export function zoneStatus(days: number | null, checkIn?: BodyCheckIn): ZoneStatus {
  return hasFeeling(checkIn) ? 'hurt' : trainStatus(days);
}

/** Pain, or anything rated "bad", opens the follow-up questions. */
export function isConcerning(feel: BodyCheckIn['feel']): boolean {
  return !!feel.pain || Object.values(feel).includes('bad');
}

/**
 * Advice is paraphrased from the HHS Physical Activity Guidelines, 2nd ed.,
 * "Active and Safe" chapter (pp. 88 to 93): increase activity gradually
 * ("start low and go slow"), joint pain is a symptom worth asking a provider
 * about, and people who develop new symptoms as they get more active should
 * consult a health care provider. It never diagnoses.
 */
export const ADVICE_CITATION: Citation = {
  sourceIds: ['hhs-pag'],
  sourceUrl: 'https://odphp.health.gov/sites/default/files/2019-09/Physical_Activity_Guidelines_2nd_edition.pdf',
};

export type Advice = { tone: 'ok' | 'warn' | 'pending'; title: string; text: string; cite?: Citation } | null;

export function adviceFor(feel: BodyCheckIn['feel'], fu: BodyCheckIn['followUps']): Advice {
  if (!isConcerning(feel)) return null;
  if (FOLLOW_UPS.some(q => fu[q.key] == null))
    return { tone: 'pending', title: '', text: "Answer the questions above and you'll get a quick suggestion." };
  // Sharp, in a joint, over a week, or swelling/numbness/tingling: lean toward getting it checked.
  const redFlag = fu.kind === 1 || fu.where === 1 || fu.long === 2 || fu.nerve === 1;
  return redFlag
    ? { tone: 'warn', title: 'Rest this area today.', cite: ADVICE_CITATION,
        text: "Skip training and stretching it for now. Joint pain and other new symptoms are worth checking with a doctor or physical therapist, especially if it doesn't ease up in a few days." }
    : { tone: 'ok', title: 'Take it easy on this area.', cite: ADVICE_CITATION,
        text: "Light, gentle movement is usually okay if it feels fine. Go slow, and stop if it starts to hurt more. If this is new and sticks around, check with your doctor." };
}

export interface Focus { train: ZoneId[]; stretch: ZoneId[]; rest: ZoneId[] }

/**
 * Today's focus: rest beats stretch beats train. With `stretchDays`, areas
 * not stretched in 5+ days join the Stretch list too (hips and shoulders first).
 */
export function todaysFocus(
  days: Record<ZoneId, number | null>,
  checkIns: Partial<Record<ZoneId, BodyCheckIn>>,
  stretchDays?: Record<ZoneId, number | null>,
): Focus {
  const f: Focus = { train: [], stretch: [], rest: [] };
  const rank: Partial<Record<TrainStatus, number>> = { neg: 0, heads: 1 };
  for (const z of ZONE_IDS) {
    const feel = checkIns[z]?.feel ?? {};
    const t = trainStatus(days[z]);
    if (isConcerning(feel) || t === 'rest') f.rest.push(z);
    else if (feel.stiff || feel.sore) f.stretch.push(z);
    else if (t in rank) f.train.push(z);
  }
  f.train.sort((a, b) => rank[trainStatus(days[a])]! - rank[trainStatus(days[b])]!);
  if (stretchDays) {
    for (const z of ZONE_IDS) {
      if (stretchStatus(stretchDays[z]) === 'due' && !f.rest.includes(z) && !f.stretch.includes(z)) f.stretch.push(z);
    }
    f.stretch.sort(byStretchPriority);
  }
  return f;
}

/** Fake "days since worked" for previewing before the workout box exists. */
export const SAMPLE_DAYS: Record<ZoneId, number | null> = {
  neck: 6, shoulders: 1, chest: 3, arms: 2, back: 2, core: 6, hips: 4, glutes: 2, quads: 2, hamstrings: 5, calves: 3,
};
