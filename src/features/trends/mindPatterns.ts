// Trends: Mind. Plain rules (no storage, easy to test).
// Big rule (Devin, Dec 4): counts, ratings and picked labels only. Never anything typed
// (session notes, journal text). Nothing that reads like a diagnosis. No streak guilt.
import type { JournalEntry, LifeMap, MindSession } from '../../data';
import { towardCount, weekKey } from '../mind/lifemap';
import { SHELVES, SKILLS, type ShelfId } from '../mind/skills';
import type { RangeDays } from './feelPatterns';
import { daysBefore } from './foodPatterns';

/** "What's helping" needs this many rated uses of a skill. */
export const MIN_RATED = 3;
/** Helpfulness looks back this far, whatever the range: ratings build up slowly. */
export const HELP_DAYS = 90;

type Session = Pick<MindSession, 'date' | 'skillId' | 'helped' | 'feelings' | 'details'>;
const inRange = (date: string, today: string, days: number) => date <= today && date > daysBefore(today, days);

export const skillTitle = (id: string) => SKILLS.find((s) => s.id === id)?.title ?? id;
const shelfOf = (id: string): ShelfId | undefined => SKILLS.find((s) => s.id === id)?.shelf;

export interface SkillHelp {
  skillId: string;
  title: string;
  yes: number;
  little: number;
  no: number;
  rated: number;
}

/**
 * "Did that help?" by skill, last 90 days, skills with 3+ answers.
 * helping: not mostly "Not really", best yes rate first. notYet: "Not really" half the time or more.
 */
export function skillHelp(sessions: Session[], today: string): { helping: SkillHelp[]; notYet: SkillHelp[] } {
  const by = new Map<string, SkillHelp>();
  for (const s of sessions) {
    if (!s.helped || !inRange(s.date, today, HELP_DAYS)) continue;
    const row = by.get(s.skillId) ?? { skillId: s.skillId, title: skillTitle(s.skillId), yes: 0, little: 0, no: 0, rated: 0 };
    row[s.helped === 'yes' ? 'yes' : s.helped === 'little' ? 'little' : 'no']++;
    row.rated++;
    by.set(s.skillId, row);
  }
  const rows = [...by.values()].filter((r) => r.rated >= MIN_RATED);
  const rate = (r: SkillHelp) => (r.yes + r.little * 0.5) / r.rated;
  return {
    helping: rows.filter((r) => r.no / r.rated < 0.5).sort((a, b) => rate(b) - rate(a) || b.rated - a.rated),
    notYet: rows.filter((r) => r.no / r.rated >= 0.5).sort((a, b) => b.no - a.no),
  };
}

/** Skill uses per shelf in the range, in shelf order. Shelves with 0 still show. */
export function shelfUse(sessions: Session[], today: string, range: RangeDays): { shelf: ShelfId; title: string; count: number }[] {
  const recent = sessions.filter((s) => inRange(s.date, today, range));
  return SHELVES.map((sh) => ({
    shelf: sh.id,
    title: sh.title,
    count: recent.filter((s) => shelfOf(s.skillId) === sh.id).length,
  }));
}

/** Feeling chips and emotion families picked inside skills, most common first (top 6). */
export function topFeelings(sessions: Session[], today: string, range: RangeDays): { label: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const s of sessions) {
    if (!inRange(s.date, today, range)) continue;
    const fams = Array.isArray(s.details?.families) ? (s.details.families as string[]) : [];
    for (const f of new Set([...(s.feelings ?? []), ...fams])) counts.set(f, (counts.get(f) ?? 0) + 1);
  }
  return [...counts]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
}

/**
 * Seconds until the urge dropped: the first rating after the peak that's 3 or lower,
 * or half the peak or less. null if it never dropped (or there's no wave).
 */
export function secondsToDrop(wave: number[], waveSec: number[]): number | null {
  if (wave.length < 2) return null;
  const peak = Math.max(...wave);
  const peakAt = wave.indexOf(peak);
  for (let i = peakAt + 1; i < wave.length; i++) {
    if (wave[i] <= 3 || wave[i] <= peak / 2) return waveSec[i] ?? null;
  }
  return null;
}

export interface UrgeRow {
  urge: string;
  rides: number;
  rodeOut: number;
  acted: number;
  /** Average minutes to drop: the latest 3 rides vs the ones before (90 days). */
  recentMin: number | null;
  earlierMin: number | null;
}

/** Urge surfing by urge type. Counts follow the range; the drop-time comparison looks back 90 days. */
export function urgeRows(sessions: Session[], today: string, range: RangeDays): UrgeRow[] {
  const urges = sessions.filter((s) => s.skillId === 'urge');
  const types = new Set(urges.map((s) => String(s.details?.urge || 'Unnamed urge')));
  const avgMin = (secs: number[]) => (secs.length ? Math.round(secs.reduce((a, b) => a + b, 0) / secs.length / 60) : null);
  return [...types]
    .map((urge) => {
      const mine = urges.filter((s) => String(s.details?.urge || 'Unnamed urge') === urge);
      const recent = mine.filter((s) => inRange(s.date, today, range));
      const drops = mine
        .filter((s) => inRange(s.date, today, HELP_DAYS))
        .sort((a, b) => (a.date < b.date ? -1 : 1))
        .map((s) => secondsToDrop((s.details?.wave as number[]) ?? [], (s.details?.waveSec as number[]) ?? []))
        .filter((x): x is number => x !== null);
      const enough = drops.length >= 4;
      return {
        urge,
        rides: recent.length,
        rodeOut: recent.filter((s) => s.details?.outcome === 'rode').length,
        acted: recent.filter((s) => s.details?.outcome === 'did').length,
        recentMin: enough ? avgMin(drops.slice(-3)) : null,
        earlierMin: enough ? avgMin(drops.slice(0, -3)) : null,
      };
    })
    .filter((r) => r.rides > 0 || r.recentMin !== null)
    .sort((a, b) => b.rides - a.rides);
}

/** Plain words for the drop-time comparison. Celebrates drops; never shames a slower stretch. */
export function dropLine(r: UrgeRow): string | null {
  if (r.recentMin === null || r.earlierMin === null) return null;
  if (r.recentMin < r.earlierMin) return `Dropping faster: about ${r.recentMin} min lately, down from ${r.earlierMin}.`;
  if (r.recentMin > r.earlierMin) return `Lately they've taken a bit longer (about ${r.recentMin} min). Some waves are bigger. You still got through them.`;
  return `Usually drops in about ${r.recentMin} min.`;
}

/** Journal: days written and mood tags in the range. Never the text. */
export function journalStats(entries: Pick<JournalEntry, 'date' | 'mood'>[], today: string, range: RangeDays) {
  const recent = entries.filter((e) => inRange(e.date, today, range));
  const moods = (['Good', 'Okay', 'Low', 'Rough'] as const).map((m) => ({ mood: m, count: recent.filter((e) => e.mood === m).length }));
  return { days: new Set(recent.map((e) => e.date)).size, entries: recent.length, moods };
}

/** Summary line: the skill helping most (yes on 60%+ of 3+ ratings). */
export function mindHeadline(help: SkillHelp[]): { text: string; kind: 'good' } | null {
  const top = help.find((r) => r.yes / r.rated >= 0.6);
  return top ? { text: `${top.title} helped ${top.yes} of ${top.rated} times you rated it.`, kind: 'good' } : null;
}

// ---------- Mind extras (Dec 5, 2026) ----------

export interface Drop {
  uses: number;
  before: number;
  after: number;
}
const avg = (xs: number[]) => Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10;
const num = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);

/** Before vs after: Check the facts (0 to 10) and thought records (belief %). Only uses with both ratings. */
export function feelingDrops(sessions: Session[], today: string, range: RangeDays): { facts: Drop | null; thoughts: Drop | null } {
  const drop = (skillId: string, bKey: string, aKey: string): Drop | null => {
    const pairs = sessions
      .filter((s) => s.skillId === skillId && inRange(s.date, today, range))
      .map((s) => [num(s.details?.[bKey]), num(s.details?.[aKey])] as const)
      .filter((p): p is readonly [number, number] => p[0] !== null && p[1] !== null);
    return pairs.length ? { uses: pairs.length, before: avg(pairs.map((p) => p[0])), after: avg(pairs.map((p) => p[1])) } : null;
  };
  return { facts: drop('facts', 'before', 'after'), thoughts: drop('tr', 'beliefBefore', 'beliefAfter') };
}

/** Thinking traps picked in thought records and Check the facts, top 3. */
export function topTraps(sessions: Session[], today: string, range: RangeDays): { label: string; count: number }[] {
  const counts = new Map<string, number>();
  const add = (t: string) => counts.set(t, (counts.get(t) ?? 0) + 1);
  for (const s of sessions) {
    if (!inRange(s.date, today, range)) continue;
    if (s.skillId === 'tr' && Array.isArray(s.details?.traps)) for (const t of new Set(s.details.traps as string[])) add(t);
    if (s.skillId === 'facts') {
      const m = s.details?.mindTrap;
      if (m === 'Mind-reading' || m === 'Fortune-telling') add(m);
      if (m === 'Both') {
        add('Mind-reading');
        add('Fortune-telling');
      }
    }
  }
  return [...counts]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);
}

/** PLEASE: how often each basic came up low. Substances are left out on purpose (Devin, Dec 5). */
export const PLEASE_NAMES: Record<string, string> = {
  pain: 'Pain or illness',
  food: 'Eating',
  sleep: 'Sleep',
  move: 'Exercise',
  water: 'Water',
};
export function pleaseLow(sessions: Session[], today: string, range: RangeDays): { checks: number; low: { key: string; label: string; count: number }[] } {
  const checks = sessions.filter((s) => s.skillId === 'please' && inRange(s.date, today, range));
  const low = Object.entries(PLEASE_NAMES)
    .map(([key, label]) => ({
      key,
      label,
      count: checks.filter((s) => Array.isArray(s.details?.low) && (s.details.low as string[]).includes(key)).length,
    }))
    .filter((r) => r.count > 0)
    .sort((a, b) => b.count - a.count);
  return { checks: checks.length, low };
}

/**
 * Life Map: toward moves per week (other skills' toward moves plus the weekly move when checked off),
 * and the week's "struggles feel" rating. 7 days = this week; 30 = 5 weeks; 90 = 13 weeks. Oldest first.
 */
export function towardWeeks(
  sessions: MindSession[],
  map: LifeMap | null,
  today: string,
  range: RangeDays,
): { week: string; moves: number; feel: LifeMap['weeks'][string]['feel'] }[] {
  if (!map?.setupDone) return [];
  const n = range === 7 ? 1 : range === 30 ? 5 : 13;
  const [y, m, d] = today.split('-').map(Number);
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const week = weekKey(new Date(y, m - 1, d - i * 7));
    out.push({ week, moves: towardCount(sessions, map, week), feel: map.weeks[week]?.feel ?? '' });
  }
  return out;
}
