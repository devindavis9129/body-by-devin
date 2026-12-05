// On a rough day, show one past win back (Dec 5, 2026).
// Sources: the Wins box on Today, and ABC "small win" picks from the Mind tab.
// Looks back 60 days, skips today, and picks the same win all day (changes tomorrow).
import type { DailyLog, MindSession } from '../../data';

export interface PastWin {
  text: string;
  date: string;
}

const LOOKBACK_DAYS = 60;
const MAX_CHARS = 140;
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const toDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const daysBetween = (a: string, b: string) => Math.round((toDate(b).getTime() - toDate(a).getTime()) / 86_400_000);

function trim(text: string): string {
  const t = text.trim().replace(/\s+/g, ' ');
  return t.length > MAX_CHARS ? `${t.slice(0, MAX_CHARS - 1).trimEnd()}…` : t;
}

/** All wins in the window, newest first. */
export function collectWins(logs: DailyLog[], sessions: MindSession[], today: string): PastWin[] {
  const inWindow = (date: string) => {
    const ago = daysBetween(date, today);
    return ago >= 1 && ago <= LOOKBACK_DAYS;
  };
  const wins: PastWin[] = [];
  for (const log of logs) {
    if (!inWindow(log.date)) continue;
    // A Wins box can hold several wins, one per line.
    for (const line of (log.wins ?? '').split('\n')) {
      if (line.trim()) wins.push({ text: trim(line), date: log.date });
    }
  }
  for (const s of sessions) {
    const pick = s.skillId === 'abc' && s.details?.part === 'B' ? String(s.details.pick ?? s.note ?? '') : '';
    if (pick.trim() && inWindow(s.date)) wins.push({ text: trim(pick), date: s.date });
  }
  return wins.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

/** One win for today: the same pick all day, a different one tomorrow. */
export function pickPastWin(logs: DailyLog[], sessions: MindSession[], today: string): PastWin | null {
  const wins = collectWins(logs, sessions, today);
  if (!wins.length) return null;
  let h = 0;
  for (const c of today) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return wins[h % wins.length];
}

/** "yesterday", "on Tuesday", "on Nov 20". */
export function whenLabel(date: string, today: string): string {
  const ago = daysBetween(date, today);
  if (ago === 1) return 'yesterday';
  const d = toDate(date);
  if (ago <= 6) return `on ${DAYS[d.getDay()]}`;
  return `on ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}
