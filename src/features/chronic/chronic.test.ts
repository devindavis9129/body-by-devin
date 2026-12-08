import { describe, expect, it } from 'vitest';
import { changeText, customSpot, lastPain, reportLines, spotView, trendWord } from './chronic';

const e = (pain: number | null, extra: Partial<{ flare: boolean; helped: string[]; note: string }> = {}) => ({ pain, flare: false, helped: [], note: '', ...extra });
const spot = { id: 'lower-back', label: 'Lower back' };

describe('chronic pain', () => {
  it('compares to the last rating', () => {
    const logs = [{ date: '2026-12-06', chronic: { 'lower-back': e(4) } }, { date: '2026-12-07', chronic: {} }] as never;
    const last = lastPain(logs, 'lower-back', '2026-12-08');
    expect(last).toEqual({ date: '2026-12-06', pain: 4 });
    expect(changeText(6, last)).toBe('worse than last time (4)');
    expect(changeText(2, last)).toBe('better than last time (4)');
    expect(changeText(null, last)).toBe('');
  });

  it('builds the trend and report', () => {
    const logs = [
      { date: '2026-12-01', chronic: { 'lower-back': e(8, { flare: true, helped: ['Heat'] }) } },
      { date: '2026-12-02', chronic: { 'lower-back': e(6) } },
      { date: '2026-12-07', chronic: { 'lower-back': e(3, { note: 'Better after walking' }) } },
      { date: '2026-12-08', chronic: { 'lower-back': e(2) } },
    ] as never;
    const v = spotView(logs, spot, '2026-12-08', 8);
    expect(v).toMatchObject({ logged: 4, avg: 4.8, best: 2, worst: 8, flares: ['2026-12-01'], roughDays: 1 });
    expect(v.helpedRough).toEqual([{ label: 'Heat', count: 1 }]);
    expect(trendWord(v)).toBe('better');
    const r = reportLines([v], '2026-12-08', 8);
    expect(r.sections[0].lines[0]).toMatch(/Logged 4 of 8 days. Average 4.8/);
    expect(r.sections[0].lines.join(' ')).toMatch(/Better after walking/);
  });

  it('makes ids for your own spots', () => {
    expect(customSpot(' Tail bone ')).toEqual({ id: 'c:tail-bone', label: 'Tail bone' });
  });
});
