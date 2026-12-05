import { describe, expect, it } from 'vitest';
import { daysBefore } from './foodPatterns';
import { dropLine, journalStats, mindHeadline, secondsToDrop, shelfUse, skillHelp, topFeelings, urgeRows } from './mindPatterns';

const TODAY = '2026-12-05';
const day = (i: number) => daysBefore(TODAY, i);
const s = (date: string, skillId: string, helped: string | null, extra: Record<string, unknown> = {}) =>
  ({ date, skillId, helped, feelings: [], details: {}, note: 'PRIVATE TEXT', ...extra }) as never;

describe('skillHelp', () => {
  it('needs 3 ratings and splits helping from not yet', () => {
    const sessions = [
      s(day(1), 'lx', 'yes'), s(day(2), 'lx', 'yes'), s(day(3), 'lx', 'little'),
      s(day(1), 'g', 'no'), s(day(2), 'g', 'no'), s(day(3), 'g', 'yes'),
      s(day(1), 'bs', 'yes'), s(day(2), 'bs', 'yes'),
    ];
    const { helping, notYet } = skillHelp(sessions, TODAY);
    expect(helping.map((r) => r.skillId)).toEqual(['lx']);
    expect(notYet.map((r) => r.skillId)).toEqual(['g']);
    expect(mindHeadline(helping)).toEqual({ text: `${helping[0].title} helped 2 of 3 times you rated it.`, kind: 'good' });
  });
});

describe('use and feelings', () => {
  it('counts by shelf and merges feeling chips with emotion families', () => {
    const sessions = [
      s(day(0), 'lx', null, { feelings: ['Anxious'] }),
      s(day(1), 'name', null, { details: { families: ['Anxious', 'Sad'] } }),
      s(day(20), 'lx', null),
    ];
    expect(shelfUse(sessions, TODAY, 7).find((x) => x.shelf === 'calm')?.count).toBe(1);
    expect(topFeelings(sessions, TODAY, 7)).toEqual([{ label: 'Anxious', count: 2 }, { label: 'Sad', count: 1 }]);
  });
});

describe('urges', () => {
  it('finds when the wave dropped', () => {
    expect(secondsToDrop([6, 8, 7, 3], [0, 60, 120, 180])).toBe(180);
    expect(secondsToDrop([9, 8, 4], [0, 60, 120])).toBe(120);
    expect(secondsToDrop([5, 6, 7], [0, 60, 120])).toBeNull();
  });

  it('celebrates faster drops once there are 4+ rides', () => {
    const ride = (i: number, sec: number, outcome = 'rode') =>
      s(day(i), 'urge', null, { details: { urge: 'Drink', wave: [8, 2], waveSec: [0, sec], outcome } });
    const rows = urgeRows([ride(40, 900), ride(30, 660), ride(5, 300), ride(3, 360), ride(1, 240, 'did')], TODAY, 7);
    expect(rows[0]).toMatchObject({ urge: 'Drink', rides: 3, rodeOut: 2, acted: 1, earlierMin: 13, recentMin: 5 });
    expect(dropLine(rows[0])).toBe('Dropping faster: about 5 min lately, down from 13.');
  });
});

describe('journalStats', () => {
  it('counts days and mood tags, never text', () => {
    const j = journalStats(
      [{ date: day(0), mood: 'Good' }, { date: day(0), mood: '' }, { date: day(2), mood: 'Low' }] as never,
      TODAY,
      7,
    );
    expect(j.days).toBe(2);
    expect(JSON.stringify(j)).not.toContain('PRIVATE');
    expect(j.moods.find((m) => m.mood === 'Low')?.count).toBe(1);
  });
});
