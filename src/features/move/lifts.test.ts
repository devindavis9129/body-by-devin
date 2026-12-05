import { describe, expect, it } from 'vitest';
import type { MovementEntry } from '../../data';
import { getMove, MOVES } from './library';
import { gettingStronger, isTrackable, liftHistory, parseDose, progressNudge, setsLabel, startingSets } from './lifts';

const weighted = MOVES.find((m) => m.kind === 'strength' && (m.equipment === 'dumbbells' || m.equipment === 'gym') && parseDose(m.dose))!;
const bodyweight = MOVES.find((m) => m.kind === 'strength' && m.equipment === 'none' && parseDose(m.dose))!;
const entry = (date: string, moveId: string, sets: { reps: number; weight: number | null }[]) =>
  ({ date, type: 'weights', lifts: [{ moveId, sets }] }) as unknown as MovementEntry;
const three = (reps: number, weight: number | null) => [0, 1, 2].map(() => ({ reps, weight }));

describe('sets, reps and weight', () => {
  it('reads reps doses and skips timed holds', () => {
    expect(parseDose('3 x 10')).toEqual({ sets: 3, reps: 10 });
    expect(parseDose('2 x 8 each side')).toEqual({ sets: 2, reps: 8 });
    expect(parseDose('3 x 20 sec')).toBeNull();
    expect(parseDose('5 sec each way x 3')).toBeNull();
    expect(isTrackable(weighted)).toBe(true);
    expect(MOVES.filter((m) => m.kind === 'stretch').some((m) => isTrackable(m))).toBe(false);
  });

  it('fills in from the plan, then from last time', () => {
    expect(startingSets(weighted, '3 x 10', [])).toEqual(three(10, null));
    const h = liftHistory([entry('2026-12-01', weighted.id, three(12, 20))], weighted.id);
    expect(startingSets(weighted, '3 x 10', h)).toEqual(three(12, 20));
    expect(setsLabel(three(12, 20))).toBe('3 × 12 @ 20 lb');
    expect(setsLabel([{ reps: 10, weight: null }, { reps: 8, weight: null }])).toBe('10, 8 reps');
  });

  it('nudges after two steady logs that hit the plan', () => {
    const h = (a: number, b: number, w: number | null) =>
      liftHistory([entry('2026-12-01', 'x', three(a, w)), entry('2026-12-03', 'x', three(b, w))], 'x');
    expect(progressNudge(weighted, '3 x 10', h(10, 10, 20))).toMatch(/\+5 lb/);
    expect(progressNudge(bodyweight, '3 x 10', h(10, 10, null))).toMatch(/2 more reps this time/);
    expect(progressNudge(weighted, '3 x 10', h(8, 8, 20))).toBeNull();
    expect(progressNudge(weighted, '3 x 10', h(10, 12, 20))).toBeNull();
  });

  it('getting stronger: 3+ logs, first vs latest', () => {
    const id = weighted.id;
    const rows = gettingStronger(
      [entry('2026-11-20', id, three(10, 15)), entry('2026-11-27', id, three(10, 20)), entry('2026-12-04', id, three(10, 25))],
      '2026-12-05',
    );
    expect(rows).toEqual([{ moveId: id, name: getMove(id)!.name, logs: 3, first: '15 lb × 10', latest: '25 lb × 10', dir: 'up' }]);
    expect(gettingStronger([entry('2026-12-04', id, three(10, 25))], '2026-12-05')).toEqual([]);
  });
});

describe('saving tracked sets', () => {
  it('keeps lifts on weights lines and cleans bad sets', async () => {
    const { normalizeMovementEntry } = await import('../../data/defaults');
    const e = normalizeMovementEntry(
      { date: '2026-12-05', type: 'weights', minutes: 20, bodyParts: ['glutes'], lifts: [{ moveId: 'a', sets: [{ reps: 10, weight: 20 }, { reps: 0 }] }, { moveId: 'b', sets: [] }] },
      'u',
    );
    expect(e?.lifts).toEqual([{ moveId: 'a', sets: [{ reps: 10, weight: 20 }] }]);
    const s = normalizeMovementEntry({ date: '2026-12-05', type: 'stretch', minutes: 10, bodyParts: ['hips'], lifts: [{ moveId: 'a', sets: [{ reps: 1 }] }] }, 'u');
    expect(s?.lifts).toBeUndefined();
  });
});
