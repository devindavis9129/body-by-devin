import { describe, expect, it } from 'vitest';
import type { MealEntry } from '../../data';
import { foodFactors, formatHours, hoursSlept, sleepView, steadyLine, targetBedtime, tipsFor, windDownTime, SLEEP_TIPS } from './sleep';
import { getSource } from '../../content/sources';

const meal = (date: string, tags: string[], slot: string, hour: number) =>
  ({ date, tags, slot, createdAt: new Date(2026, 11, Number(date.slice(8)), hour).toISOString() }) as unknown as MealEntry;

describe('sleep goal', () => {
  it('works out hours across midnight', () => {
    expect(hoursSlept('23:30', '07:00')).toBe(7.5);
    expect(hoursSlept('01:10', '07:00')).toBe(5.75);
    expect(hoursSlept('', '07:00')).toBeNull();
    expect(formatHours(7.25)).toBe('7 h 15 m');
    expect(formatHours(8)).toBe('8 h');
  });

  it('bedtime and wind-down from wake-by and target', () => {
    expect(targetBedtime('06:30', 7)).toBe('23:30');
    expect(windDownTime('06:30', 7, 45)).toBe('22:45');
    expect(windDownTime('', 7, 45)).toBe('');
    expect(windDownTime('06:30', 7, 0)).toBe('');
  });

  it('pulls late caffeine and evening alcohol from the Food log (day before waking)', () => {
    const meals = [meal('2026-12-04', ['caffeine'], 'snack', 15), meal('2026-12-04', ['alcohol'], 'snack', 13), meal('2026-12-05', ['alcohol'], 'dinner', 19)];
    expect(foodFactors(meals, '2026-12-05')).toEqual(['caffeine']);
    expect(foodFactors([meal('2026-12-04', ['caffeine'], 'breakfast', 8)], '2026-12-05')).toEqual([]);
  });

  it('tips: matched first, every tip sourced', () => {
    const { matched, rest } = tipsFor(['caffeine']);
    expect(matched.map((t) => t.id)).toEqual(['caffeine']);
    expect(matched.length + rest.length).toBe(SLEEP_TIPS.length);
    for (const t of SLEEP_TIPS) for (const id of t.sources) expect(getSource(id)).toBeTruthy();
  });

  it('trends: hours vs target, steadiness, factors', () => {
    const log = (date: string, bed: string, wake: string, factors: string[] = [], sleep?: number) =>
      ({ date, bedtime: bed, wakeTime: wake, sleepHours: hoursSlept(bed, wake), feel: sleep ? { sleep } : {}, sleepFactors: factors }) as never;
    const v = sleepView(
      [log('2026-12-02', '23:00', '07:00'), log('2026-12-03', '00:30', '07:00', ['screens'], 2), log('2026-12-04', '23:00', '07:15'), log('2026-12-05', '23:00', '06:45')],
      [],
      '2026-12-05',
      7,
      7,
    );
    expect(v.nights).toBe(4);
    expect(v.hitTarget).toBe(3);
    expect(v.wakeSpreadMin).toBe(8);
    expect(v.factors).toEqual([{ factor: 'screens', rough: 1, all: 1 }]);
    expect(steadyLine(8)).toMatch(/Steady/);
    expect(steadyLine(75)).toMatch(/1 h 15 m/);
  });
});

describe('older logs (Dec 6 crash fix)', () => {
  it('handles logs saved before the sleep fields existed', () => {
    const old = { date: '2026-12-03', sleepHours: 7, feel: {} } as never;
    expect(() => sleepView([old], [], '2026-12-05', 7, 7)).not.toThrow();
  });
});
