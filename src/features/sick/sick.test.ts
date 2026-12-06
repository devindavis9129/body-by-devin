import { describe, expect, it } from 'vitest';
import { adjustForSick, lastSickDay, minusSickDays, needsStillSick, sickDayNumber, sickSummary } from './sick';
import { nodText } from '../food/food';
import { suggest } from '../move/suggest';

const sick = (symptoms: string[], level = '') => ({ symptoms, level, better: false }) as never;

describe("I'm sick", () => {
  it('counts days and knows when to ask "Still sick?"', () => {
    expect(sickDayNumber('2026-12-06', '2026-12-06')).toBe(1);
    expect(sickDayNumber('2026-12-06', '2026-12-08')).toBe(3);
    expect(needsStillSick('2026-12-06', '2026-12-06', null)).toBe(false);
    expect(needsStillSick('2026-12-06', '2026-12-07', null)).toBe(true);
    expect(needsStillSick('2026-12-06', '2026-12-07', sick([]))).toBe(false);
    expect(needsStillSick('', '2026-12-07', null)).toBe(false);
  });

  it('remembers the last sick day', () => {
    const logs = [{ date: '2026-12-05', sick: sick(['cold', 'headache'], 'moderate') }, { date: '2026-12-06', sick: null }];
    expect(sickSummary(lastSickDay(logs as never, '2026-12-07')!.sick)).toBe('cold or stuffy, headache, moderate');
  });

  it("sick days don't count toward neglected, and never look freshly worked", () => {
    const s = new Set(['2026-12-05', '2026-12-06']);
    expect(minusSickDays(6, '2026-12-06', s)).toBe(4);
    expect(minusSickDays(3, '2026-12-06', s)).toBe(3);
    expect(minusSickDays(null, '2026-12-06', s)).toBeNull();
    expect(adjustForSick({ hips: 7, core: null }, '2026-12-06', s)).toEqual({ hips: 5, core: null });
  });

  it('food lines go easy', () => {
    expect(nodText([{ tags: ['salty'], portion: 'regular' } as never], false, true)).toMatch(/Anything you can keep down counts/);
  });

  it('Move suggests a floor day', () => {
    const days = Object.fromEntries(['neck', 'shoulders', 'chest', 'arms', 'back', 'core', 'hips', 'glutes', 'quads', 'hamstrings', 'calves'].map((z) => [z, 9]));
    const s = suggest({ checkIns: {}, days: days as never, bloat: null, mood: null, sick: true });
    expect(s.level).toBe(0);
    expect(s.reasons[0]).toMatch(/sick/);
  });
});
