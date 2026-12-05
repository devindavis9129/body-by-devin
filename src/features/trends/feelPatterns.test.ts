import { describe, expect, it } from 'vitest';
import { bucket, feelDays, feelHeadlines, gutTagDays } from './feelPatterns';

const TODAY = '2026-12-05';
const log = (date: string, feel: Record<string, number>, extra: Record<string, unknown> = {}) =>
  ({ date, feel, gutTags: [], feelUpdates: [], mood: null, stiffness: null, bloat: null, ...extra }) as never;

describe('bucket', () => {
  it('flips for items where lower is better', () => {
    expect(bucket('mood', 5)).toBe('good');
    expect(bucket('mood', 2)).toBe('rough');
    expect(bucket('mood', 3)).toBe('okay');
    expect(bucket('stress', 1)).toBe('good');
    expect(bucket('gut', 4)).toBe('rough');
  });
});

describe('feelDays', () => {
  const logs = [
    log('2026-12-05', { mood: 4, gut: 4 }),
    log('2026-12-04', { mood: 2, gut: 5 }),
    log('2026-12-03', { mood: 3, gut: 1 }),
    log('2026-11-20', { mood: 5 }), // outside 7 days
  ];

  it('counts good, okay, rough days in range', () => {
    const rows = feelDays(logs, TODAY, 7, ['mood', 'gut']);
    expect(rows.find((r) => r.id === 'mood')).toMatchObject({ good: 1, okay: 1, rough: 1, logged: 3 });
    expect(rows.find((r) => r.id === 'gut')).toMatchObject({ good: 1, okay: 0, rough: 2, logged: 3 });
  });

  it('uses the end-of-day score after updates', () => {
    const l = log(TODAY, { mood: 2 }, { feelUpdates: [{ at: 'x', scores: { mood: 5 } }] });
    expect(feelDays([l], TODAY, 7, ['mood'])[0]).toMatchObject({ good: 1, rough: 0 });
  });

  it('keeps items that are off only when they have days', () => {
    const rows = feelDays(logs, TODAY, 30, ['mood']);
    expect(rows.map((r) => r.id)).toEqual(['mood', 'gut']);
  });

  it('reads older logs that only had mood and bloat', () => {
    const old = log(TODAY, {}, { mood: 4, bloat: 4 });
    const rows = feelDays([old], TODAY, 7, ['mood', 'gut']);
    expect(rows.find((r) => r.id === 'gut')).toMatchObject({ rough: 1 });
    expect(gutTagDays([old], TODAY, 7)).toEqual([{ tag: 'bloated', label: 'Bloated', days: 1 }]);
  });
});

describe('feelHeadlines', () => {
  it('needs 3 logged days and puts rough first', () => {
    const lines = feelHeadlines([
      { id: 'gut', name: 'Gut', good: 1, okay: 0, rough: 3, logged: 4 },
      { id: 'sleep', name: 'Sleep', good: 4, okay: 1, rough: 0, logged: 5 },
      { id: 'mood', name: 'Mood', good: 0, okay: 0, rough: 2, logged: 2 },
    ]);
    expect(lines).toEqual([
      { text: 'Gut was rough 3 of 4 days.', kind: 'off' },
      { text: 'Sleep was good 4 of 5 nights.', kind: 'good' },
    ]);
  });
});
