// Life Map (ACT Matrix) helpers. Design: claude/mind-skill-life-map.md (project).
import type { LifeMap, MindSession } from '../../data';

export const STRUGGLES = ['Anxiety', 'Self-doubt', 'Loneliness', 'Anger', 'Shame', 'Old memories', 'Cravings', 'Feeling not enough', 'Overthinking'];
export const AWAY_MOVES = ['Scrolling', 'Avoiding it', 'Drinking or using', 'Snapping at people', 'Staying in bed', 'Isolating', 'Overworking', 'Numbing out'];

export const emptyLifeMap = (): LifeMap => ({
  values: [], struggles: [], away: [], toward: [], setupDone: false, weeks: {}, shrink: true, reflections: ['', '', ''], dismissed: [],
});

/** Monday of the week that holds `d`, as YYYY-MM-DD (local time). */
export function weekKey(d = new Date()): string {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}

/** Pull the line after a label ("Doing: ...") out of a session note. */
const lineOf = (note: string, label: string) => note.split('\n').find((l) => l.startsWith(label))?.slice(label.length).trim() ?? '';

/**
 * "Saved from your other skills": toward moves other skills made, newest first.
 * Solve it plans, opposite action values moves, dropping anchor's one small thing,
 * ABC good things and small wins, and conversation plans.
 */
export function towardInbox(sessions: MindSession[], map: LifeMap): { text: string; source: string }[] {
  const have = new Set([...map.toward.map((t) => t.text), ...map.dismissed]);
  const out: { text: string; source: string }[] = [];
  const add = (text: string, source: string) => {
    const t = text.trim();
    if (t && !have.has(t) && !out.some((o) => o.text === t)) out.push({ text: t, source });
  };
  for (const s of sessions) {
    if (!s.completed) continue;
    if (s.skillId === 'solve') add(lineOf(s.note, 'Doing:'), 'Solve it');
    else if (s.skillId === 'opp' && s.details.level === 'values') add(lineOf(s.note, 'Instead:'), 'Opposite action');
    else if (s.skillId === 'da') add(s.note, 'Dropping anchor');
    else if (s.skillId === 'abc' && (s.details.part === 'A' || s.details.part === 'B')) add(String(s.details.pick ?? ''), 'ABC');
    else if (s.skillId === 'talk') add(lineOf(s.note, 'Assert:'), 'Plan a conversation');
    if (out.length >= 8) break;
  }
  return out;
}

/** Toward moves made in a week: other skills' toward moves plus the week's checked-off move. */
export function towardCount(sessions: MindSession[], map: LifeMap, week: string): number {
  const end = new Date(`${week}T00:00:00`);
  end.setDate(end.getDate() + 7);
  const endKey = weekKey(end);
  const n = sessions.filter(
    (s) =>
      s.completed &&
      s.date >= week &&
      s.date < endKey &&
      (s.skillId === 'solve' || (s.skillId === 'opp' && s.details.level === 'values') || (s.skillId === 'da' && s.note) || (s.skillId === 'abc' && s.details.part !== 'C') || s.skillId === 'talk'),
  ).length;
  return n + (map.weeks[week]?.done ? 1 : 0);
}

/** How big the struggles feel, as a number for the chart (bigger 3, same 2, smaller 1). */
export const feelNumber = (f: string) => (f === 'bigger' ? 3 : f === 'same' ? 2 : f === 'smaller' ? 1 : null);
