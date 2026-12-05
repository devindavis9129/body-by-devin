// Trends: How I feel. Plain rules (no storage, easy to test).
// Each day counts once, using where things stood at the end of that day
// (the first log plus any "Something changed?" updates).
import type { DailyLog, FeelItemId, GutTag, Rating } from '../../data';
import { latest } from '../feel-better/feel';
import { FEEL_ITEMS, GUT_TAGS, feelItem, goodness } from '../feel-better/items';
import { daysBefore } from './foodPatterns';

export type Bucket = 'good' | 'okay' | 'rough';
export type RangeDays = 7 | 30 | 90;
export const RANGES: RangeDays[] = [7, 30, 90];

/** Below this many logged days, an item's read is "early". */
export const MIN_DAYS = 3;

type Log = Pick<DailyLog, 'date' | 'feel' | 'gutTags' | 'feelUpdates' | 'mood' | 'stiffness' | 'bloat'>;

/** 1 to 2 on the rough end = rough, 3 = okay, 4 to 5 on the good end = good. */
export function bucket(id: FeelItemId, score: Rating): Bucket {
  const g = goodness(feelItem(id), score);
  if (g < 0.5) return 'rough';
  if (g > 0.5) return 'good';
  return 'okay';
}

export interface ItemDays {
  id: FeelItemId;
  name: string;
  good: number;
  okay: number;
  rough: number;
  /** Days with a score for this item. */
  logged: number;
}

const inRange = (date: string, today: string, days: number) => date <= today && date > daysBefore(today, days);

/** Each logged day's end-of-day scores and gut tags, in the range. */
function daysInRange(logs: Log[], today: string, days: number) {
  return logs.filter((l) => inRange(l.date, today, days)).map((l) => ({ date: l.date, ...latest(l) }));
}

/**
 * Good / okay / rough day counts per item. Items the user has on come first, in
 * their order; items they turned off still show if they have days in the range.
 */
export function feelDays(logs: Log[], today: string, days: number, onItems: FeelItemId[]): ItemDays[] {
  const dayList = daysInRange(logs, today, days);
  const order = [...onItems, ...FEEL_ITEMS.map((i) => i.id).filter((id) => !onItems.includes(id))];
  return order
    .map((id) => {
      const row: ItemDays = { id, name: feelItem(id).name, good: 0, okay: 0, rough: 0, logged: 0 };
      for (const d of dayList) {
        const s = d.scores[id];
        if (!s) continue;
        row[bucket(id, s)]++;
        row.logged++;
      }
      return row;
    })
    .filter((r) => onItems.includes(r.id) || r.logged > 0);
}

/** Days each gut tag was on (end of day), most first. Only tags that showed up. */
export function gutTagDays(logs: Log[], today: string, days: number): { tag: GutTag; label: string; days: number }[] {
  const dayList = daysInRange(logs, today, days);
  return GUT_TAGS.map(({ id, label }) => ({
    tag: id,
    label,
    days: dayList.filter((d) => d.scores.gut && d.gutTags.includes(id)).length,
  }))
    .filter((t) => t.days > 0)
    .sort((a, b) => b.days - a.days);
}

const dayWord = (id: FeelItemId) => (id === 'sleep' ? 'nights' : 'days');

/**
 * Straight-talk lines for the summary card, roughest first. Only items with
 * MIN_DAYS or more logged days. Rough = rough on half or more of logged days.
 * Good = good on 60% or more.
 */
export function feelHeadlines(rows: ItemDays[]): { text: string; kind: 'off' | 'good' }[] {
  const solid = rows.filter((r) => r.logged >= MIN_DAYS);
  const rough = solid
    .filter((r) => r.rough / r.logged >= 0.5)
    .sort((a, b) => b.rough / b.logged - a.rough / a.logged)
    .map((r) => ({ text: `${r.name} was rough ${r.rough} of ${r.logged} ${dayWord(r.id)}.`, kind: 'off' as const }));
  const good = solid
    .filter((r) => r.good / r.logged >= 0.6)
    .sort((a, b) => b.good / b.logged - a.good / a.logged)
    .map((r) => ({ text: `${r.name} was good ${r.good} of ${r.logged} ${dayWord(r.id)}.`, kind: 'good' as const }));
  return [...rough, ...good];
}
