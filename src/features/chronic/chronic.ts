// Ease chronic pain (Dec 8, 2026). Design: claude/chronic-pain-spec.md (project).
// Pick chronic spots, rate each 0 to 10 (daily if wanted), see the trend, make a doctor report.
// Everything is self-reported and stays on the phone.
import type { ChronicEntry, ChronicSpot, DailyLog } from '../../data';

export const SPOT_GROUPS: { name: string; spots: ChronicSpot[] }[] = [
  { name: 'Head and neck', spots: [{ id: 'head', label: 'Head' }, { id: 'neck', label: 'Neck' }, { id: 'jaw', label: 'Jaw' }] },
  {
    name: 'Shoulders and arms',
    spots: [
      { id: 'shoulder-l', label: 'Left shoulder' },
      { id: 'shoulder-r', label: 'Right shoulder' },
      { id: 'elbows', label: 'Elbows' },
      { id: 'wrists-hands', label: 'Wrists and hands' },
    ],
  },
  { name: 'Back', spots: [{ id: 'upper-back', label: 'Upper back' }, { id: 'mid-back', label: 'Mid back' }, { id: 'lower-back', label: 'Lower back' }] },
  { name: 'Hips', spots: [{ id: 'hip-l', label: 'Left hip' }, { id: 'hip-r', label: 'Right hip' }] },
  {
    name: 'Legs',
    spots: [
      { id: 'knee-l', label: 'Left knee' },
      { id: 'knee-r', label: 'Right knee' },
      { id: 'ankles', label: 'Ankles' },
      { id: 'feet', label: 'Feet' },
    ],
  },
];

export const HELPED = ['Heat', 'Ice', 'Stretching', 'Walk', 'Rest', 'Meds', 'Massage'];

export const emptyEntry = (): ChronicEntry => ({ pain: null, flare: false, helped: [], note: '' });

export const customSpot = (label: string): ChronicSpot => ({ id: `c:${label.trim().toLowerCase().replace(/\s+/g, '-').slice(0, 40)}`, label: label.trim().slice(0, 40) });

type LogLike = Pick<DailyLog, 'date' | 'chronic'>;

/** Most recent rating before `date`. */
export function lastPain(logs: LogLike[], spotId: string, date: string): { date: string; pain: number } | null {
  let best: { date: string; pain: number } | null = null;
  for (const l of logs) {
    const p = l.chronic?.[spotId]?.pain;
    if (l.date < date && p !== null && p !== undefined && (!best || l.date > best.date)) best = { date: l.date, pain: p };
  }
  return best;
}

/** "worse than last time (4)", "better than last time (7)", "same as last time". */
export function changeText(pain: number | null, last: { pain: number } | null): string {
  if (pain === null || !last) return '';
  if (pain > last.pain) return `worse than last time (${last.pain})`;
  if (pain < last.pain) return `better than last time (${last.pain})`;
  return 'same as last time';
}

const dayNum = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86_400_000;
};
const isoOf = (n: number) => new Date(n * 86_400_000).toISOString().slice(0, 10);
const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);

export interface SpotView {
  spot: ChronicSpot;
  days: number;
  logged: number;
  avg: number | null;
  firstHalf: number | null;
  secondHalf: number | null;
  best: number | null;
  worst: number | null;
  flares: string[];
  /** What helped on rough days (7+ or flare-up), most first. */
  helpedRough: { label: string; count: number }[];
  roughDays: number;
  notes: { date: string; text: string }[];
  /** One per day, oldest first; null = not logged. */
  series: { date: string; pain: number | null; flare: boolean }[];
}

/** Trend word for first half vs second half of the window. */
export function trendWord(v: SpotView): 'better' | 'worse' | 'same' | null {
  if (v.firstHalf === null || v.secondHalf === null) return null;
  const d = v.secondHalf - v.firstHalf;
  if (d <= -0.5) return 'better';
  if (d >= 0.5) return 'worse';
  return 'same';
}

export function spotView(logs: LogLike[], spot: ChronicSpot, today: string, days: number): SpotView {
  const end = dayNum(today);
  const byDate = new Map(logs.map((l) => [l.date, l.chronic?.[spot.id]]));
  const series: SpotView['series'] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = isoOf(end - i);
    const e = byDate.get(date);
    series.push({ date, pain: e?.pain ?? null, flare: !!e?.flare });
  }
  const rated = series.filter((s) => s.pain !== null).map((s) => s.pain as number);
  const half = Math.floor(days / 2);
  const first = series.slice(0, half).filter((s) => s.pain !== null).map((s) => s.pain as number);
  const second = series.slice(half).filter((s) => s.pain !== null).map((s) => s.pain as number);
  const helped = new Map<string, number>();
  let roughDays = 0;
  const notes: SpotView['notes'] = [];
  for (const s of series) {
    const e = byDate.get(s.date);
    if (!e) continue;
    if ((e.pain !== null && e.pain >= 7) || e.flare) {
      roughDays++;
      for (const h of e.helped) helped.set(h, (helped.get(h) ?? 0) + 1);
    }
    if (e.note.trim()) notes.push({ date: s.date, text: e.note.trim() });
  }
  return {
    spot,
    days,
    logged: rated.length,
    avg: avg(rated),
    firstHalf: avg(first),
    secondHalf: avg(second),
    best: rated.length ? Math.min(...rated) : null,
    worst: rated.length ? Math.max(...rated) : null,
    flares: series.filter((s) => s.flare).map((s) => s.date),
    helpedRough: [...helped].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count),
    roughDays,
    notes: notes.slice(-5),
    series,
  };
}

/** "Dec 7" */
export const shortDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

/** Plain-text report lines, used by the printable page and the PDF. */
export function reportLines(views: SpotView[], today: string, days: number): { title: string; sub: string; sections: { head: string; lines: string[] }[] } {
  const start = isoOf(dayNum(today) - (days - 1));
  return {
    title: 'Pain summary',
    sub: `${shortDate(start)} to ${shortDate(today)}, ${today.slice(0, 4)} · from Body By Devin (self-reported)`,
    sections: views.map((v) => {
      const t = trendWord(v);
      const lines = [
        v.logged
          ? `Logged ${v.logged} of ${v.days} days. Average ${v.avg} / 10${v.firstHalf !== null && v.secondHalf !== null ? ` (first half ${v.firstHalf}, second half ${v.secondHalf}${t ? `, ${t === 'same' ? 'about the same' : t}` : ''})` : ''}.`
          : `Not logged in this period.`,
      ];
      if (v.logged) lines.push(`Best ${v.best}, worst ${v.worst}. Flare-ups: ${v.flares.length}${v.flares.length ? ` (${v.flares.map(shortDate).join(', ')})` : ''}.`);
      if (v.helpedRough.length) lines.push(`On rough days, what helped (self-reported): ${v.helpedRough.map((h) => `${h.label.toLowerCase()} ${h.count}`).join(', ')}.`);
      for (const n of v.notes) lines.push(`Note, ${shortDate(n.date)}: "${n.text}"`);
      return { head: v.spot.label, lines };
    }),
  };
}
