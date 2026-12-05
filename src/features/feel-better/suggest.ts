// How I feel → Mind: on rough days, suggest a Mind skill or two that fit.
// Plain functions, no screens. Picks get smarter as "Did that help?" answers come in.
import type { FeelItemId, MindSession, Rating } from '../../data';
import { BUILT_SKILLS } from '../mind/skills';

type Scores = Partial<Record<FeelItemId, Rating>>;

export type NeedId = 'wave' | 'stress' | 'mood' | 'connection' | 'motivation' | 'focus' | 'basics';

interface Need {
  id: NeedId;
  /** Short line shown with the suggestion. */
  reason: string;
  /** Skill ids that fit, best first. */
  skills: string[];
  hit: (s: Scores) => boolean;
}

const low = (v?: Rating) => v !== undefined && v <= 2;
const high = (v?: Rating) => v !== undefined && v >= 4;

/** In priority order. "Rough end" = 1 to 2, or 4 to 5 for Stress. */
export const NEEDS: Need[] = [
  { id: 'wave', reason: "Mood's low and stress is high", skills: ['stop', 'da'], hit: (s) => low(s.mood) && high(s.stress) },
  { id: 'stress', reason: 'Stress is high', skills: ['lx', 'da', 'g'], hit: (s) => high(s.stress) },
  { id: 'mood', reason: "Mood's low", skills: ['name', 'opp'], hit: (s) => low(s.mood) },
  { id: 'connection', reason: 'Feeling disconnected', skills: ['opp', 'talk'], hit: (s) => low(s.connection) },
  { id: 'motivation', reason: "Motivation's low", skills: ['map', 'opp'], hit: (s) => low(s.motivation) },
  { id: 'focus', reason: 'Focus is foggy', skills: ['g', 'lx'], hit: (s) => low(s.focus) },
  { id: 'basics', reason: 'Running low on sleep or energy', skills: ['please'], hit: (s) => low(s.sleep) || low(s.energy) },
];

/** Which needs today's scores show. A big wave covers plain stress and mood. */
export function needsFor(scores: Scores): Need[] {
  const hits = NEEDS.filter((n) => n.hit(scores));
  return hits.some((n) => n.id === 'wave') ? hits.filter((n) => n.id !== 'stress' && n.id !== 'mood') : hits;
}

export interface Suggestion {
  skillId: string;
  reason: string;
}

/** What the "Did that help?" answers say about each skill. */
function history(sessions: MindSession[], today: string) {
  const cutoff = shiftDays(today, -60);
  const yes = new Map<string, number>();
  const little = new Map<string, number>();
  const lastRated = new Map<string, { helped: string; date: string }>();
  // Sessions come newest first.
  for (const s of sessions) {
    if (s.date < cutoff || !s.helped) continue;
    if (s.helped === 'yes') yes.set(s.skillId, (yes.get(s.skillId) ?? 0) + 1);
    if (s.helped === 'little') little.set(s.skillId, (little.get(s.skillId) ?? 0) + 1);
    if (!lastRated.has(s.skillId)) lastRated.set(s.skillId, { helped: s.helped, date: s.date });
  }
  return { yes, little, lastRated, cutoff };
}

/** A skill's last "Did that help?" was "Not really" in the past 2 weeks: leave it out for now. */
function benched(skillId: string, h: ReturnType<typeof history>, today: string): boolean {
  const last = h.lastRated.get(skillId);
  return !!last && last.helped === 'no' && last.date >= shiftDays(today, -14);
}

/**
 * Up to two skills while the app is still learning. Once the top pick has
 * been rated "Yes, it helped" twice or more, just that one.
 */
export function suggestSkills(
  scores: Scores,
  sessions: MindSession[],
  starterKit: string[],
  today: string,
): Suggestion[] {
  const needs = needsFor(scores);
  if (!needs.length) return [];
  const h = history(sessions, today);

  const scored = new Map<string, { s: Suggestion; score: number }>();
  needs.forEach((need, ni) => {
    need.skills.forEach((id, si) => {
      if (!BUILT_SKILLS.has(id) || benched(id, h, today)) return;
      const score =
        (h.yes.get(id) ?? 0) * 10 + // what's helped you before wins
        (h.little.get(id) ?? 0) * 3 +
        (starterKit.includes(id) ? 2 : 0) +
        (needs.length - ni) * 1.5 + // bigger need first
        (need.skills.length - si) * 0.5; // the need's own best fit first
      const prev = scored.get(id);
      if (!prev || score > prev.score) scored.set(id, { s: { skillId: id, reason: need.reason }, score });
    });
  });

  const ranked = [...scored.values()].sort((a, b) => b.score - a.score).map((x) => x.s);
  const learned = ranked[0] && (h.yes.get(ranked[0].skillId) ?? 0) >= 2;
  return ranked.slice(0, learned ? 1 : 2);
}

function shiftDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`;
}

// "Not now" hides suggestions for the rest of the day. Kept on this phone only.
const hideKey = (date: string) => `bbd:feel-suggest-hidden:${date}`;
export function isHiddenToday(date: string): boolean {
  try {
    return localStorage.getItem(hideKey(date)) === '1';
  } catch {
    return false;
  }
}
export function hideToday(date: string): void {
  try {
    localStorage.setItem(hideKey(date), '1');
  } catch {
    /* storage off: it just shows again next time */
  }
}
