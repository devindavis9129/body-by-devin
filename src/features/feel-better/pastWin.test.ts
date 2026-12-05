import { describe, expect, it } from 'vitest';
import type { DailyLog, MindSession } from '../../data';
import { collectWins, pickPastWin, whenLabel } from './pastWin';

const TODAY = '2026-12-05';
const log = (date: string, wins: string) => ({ date, wins }) as unknown as DailyLog;
const abc = (date: string, part: string, pick: string) =>
  ({ date, skillId: 'abc', note: pick, details: { part, pick } }) as unknown as MindSession;

describe('past wins on rough days', () => {
  it('pulls from the Wins box and ABC small wins, skipping today and old days', () => {
    const wins = collectWins(
      [log(TODAY, 'today win'), log('2026-12-03', 'Gym\nCalled mom'), log('2026-09-01', 'too old')],
      [abc('2026-12-04', 'B', 'Finished the paper'), abc('2026-12-04', 'A', 'Good coffee')],
      TODAY,
    );
    expect(wins.map((w) => w.text)).toEqual(['Finished the paper', 'Gym', 'Called mom']);
  });

  it('nothing to show without wins', () => {
    expect(pickPastWin([log('2026-12-03', '  ')], [], TODAY)).toBeNull();
  });

  it('same pick all day', () => {
    const logs = [log('2026-12-01', 'a'), log('2026-12-02', 'b'), log('2026-12-03', 'c')];
    expect(pickPastWin(logs, [], TODAY)).toEqual(pickPastWin(logs, [], TODAY));
  });

  it('friendly dates', () => {
    expect(whenLabel('2026-12-04', TODAY)).toBe('yesterday');
    expect(whenLabel('2026-12-01', TODAY)).toBe('on Tuesday');
    expect(whenLabel('2026-11-20', TODAY)).toBe('on Nov 20');
  });
});
