import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { addCup, defaultWaterSettings, emptyDay, getProgress, undoLastCup } from './water';

describe('water math', () => {
  it('counts cups past the goal as extra (10 cups on an 8-cup goal = 80 oz, +2)', () => {
    const s = defaultWaterSettings('u');
    let day = emptyDay('u', '2026-12-03');
    for (let i = 0; i < 10; i++) day = addCup(day, s);
    expect(getProgress(day, s)).toMatchObject({ cups: 10, totalAmount: 80, goalAmount: 64, extraCups: 2, goalHit: true });
    expect(getProgress(undoLastCup(day), s).cups).toBe(9);
  });
});
