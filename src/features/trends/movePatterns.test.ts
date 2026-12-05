import { describe, expect, it } from 'vitest';
import { minuteBars, moveHeadlines, runnerView, staleZones, weekMinutes } from './movePatterns';

const TODAY = '2026-12-05';
const e = (date: string, type: 'cardio' | 'weights' | 'stretch', minutes: number, bodyParts: string[] = []) =>
  ({ date, type, minutes, bodyParts }) as never;

describe('minutes', () => {
  const entries = [e('2026-12-05', 'cardio', 30), e('2026-12-05', 'stretch', 10), e('2026-11-29', 'weights', 40), e('2026-11-28', 'cardio', 60)];

  it('7 days = a bar per day, split by type', () => {
    const bars = minuteBars(entries, TODAY, 7);
    expect(bars).toHaveLength(7);
    expect(bars[6]).toMatchObject({ start: TODAY, total: 40, byType: { cardio: 30, stretch: 10, weights: 0 } });
    expect(bars[0]).toMatchObject({ start: '2026-11-29', total: 40 });
  });

  it('30 and 90 days = full weeks ending today', () => {
    expect(minuteBars(entries, TODAY, 30)).toHaveLength(4);
    expect(minuteBars(entries, TODAY, 90)).toHaveLength(13);
    const last = minuteBars(entries, TODAY, 30)[3];
    expect(last).toMatchObject({ start: '2026-11-29', end: TODAY, total: 80 });
  });

  it('week minutes covers the last 7 days', () => {
    expect(weekMinutes(entries, TODAY)).toBe(80);
  });
});

describe('staleZones', () => {
  it('uses the more recent of worked and stretched', () => {
    const workouts = [{ date: '2026-11-20', zones: ['core', 'hips'] }] as never[];
    const entries = [e('2026-12-03', 'stretch', 10, ['hips'])];
    const stale = staleZones(workouts, entries, TODAY);
    const core = stale.find((z) => z.zone === 'core');
    expect(core?.days).toBe(15);
    expect(stale.find((z) => z.zone === 'hips')).toBeUndefined();
  });

  it("doesn't flag never-logged areas until logs go back a week", () => {
    const fresh = staleZones([{ date: '2026-12-04', zones: ['core'] }] as never[], [], TODAY);
    expect(fresh).toEqual([]);
  });
});

describe('runnerView', () => {
  it('null when the plan never started', () => {
    expect(runnerView([], null, TODAY, 7)).toBeNull();
  });

  it('counts runs, effort, and soreness in range', () => {
    const s = (date: string, effort: string, sore: string[] = []) =>
      ({ date, week: 2, session: 1, mode: 'run', plannedMinutes: 30, minutes: 30, completed: true, effort, sore }) as never;
    const v = runnerView([s('2026-12-04', 'hard', ['knees']), s('2026-12-02', 'easy'), s('2026-10-01', 'okay')], { week: 2 }, TODAY, 7)!;
    expect(v).toMatchObject({ week: 2, runs: 2, effort: { easy: 1, okay: 0, hard: 1 } });
    expect(v.sore).toEqual([{ spot: 'knees', count: 1 }]);
  });
});

describe('moveHeadlines', () => {
  it('names up to two stale areas and the weekly minutes', () => {
    const lines = moveHeadlines(
      [
        { zone: 'core', label: 'Core', days: 12 },
        { zone: 'hamstrings', label: 'Hamstrings', days: 9 },
      ],
      95,
    );
    expect(lines).toEqual([
      { text: "Core and hamstrings haven't been worked or stretched in 12+ days.", kind: 'off' },
      { text: '95 of 150 minutes moved this week.', kind: 'off' },
    ]);
  });
});
