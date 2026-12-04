import { describe, expect, it } from 'vitest';
import { FAMILIES, OPP_FAMILIES, OPP_FULL, OPP_URGES, copeLines, familyOf, oppOrder, pleaseTiles, toAnd, type PleaseInput } from './feelings';

describe('feeling families', () => {
  it('has 16 families and finds a family from any of its words', () => {
    expect(FAMILIES).toHaveLength(16);
    expect(familyOf('Resentful')?.name).toBe('Mad');
    expect(familyOf('Lonely')?.name).toBe('Lonely');
  });

  it('has a full opposite and urges for every opposite action family', () => {
    for (const f of OPP_FAMILIES) {
      expect(OPP_FULL[f]).toHaveLength(5);
      expect(OPP_URGES[f].length).toBeGreaterThan(0);
    }
  });
});

describe('opposite action order', () => {
  it('puts the less harmful step first at 8+ or for drinking, using, or hurting yourself', () => {
    expect(oppOrder(5, 'Yell')).toEqual(['full', 'values', 'less']);
    expect(oppOrder(8, 'Yell')[0]).toBe('less');
    expect(oppOrder(3, 'Drink or use')[0]).toBe('less');
    expect(oppOrder(null, 'Hurt myself')[0]).toBe('less');
  });
});

describe('both/and', () => {
  it('turns but, however and yet into AND', () => {
    expect(toAnd('I love him but he hurts me')).toBe('I love him AND he hurts me');
    expect(toAnd('I want to go, however I am tired')).toBe('I want to go AND I am tired');
  });
});

describe('cope ahead', () => {
  it('writes 8 rehearsal lines with their plan in them', () => {
    const l = copeLines('Meeting with my boss', 'Tomorrow', ['Anxious'], ['STOP', 'Long-exhale breathing']);
    expect(l).toHaveLength(8);
    expect(l[1]).toBe('Picture yourself tomorrow: Meeting with my boss.');
    expect(l[4]).toContain('anxious');
    expect(l[5]).toContain('STOP and Long-exhale breathing');
  });
});

describe('PLEASE', () => {
  const base: PleaseInput = {
    hour: 16, painOnMap: false, sick: null, meals: 1, sleepScore: 2, sleepHours: null, sleepQuick: '',
    moveMinutes: 0, waterCups: 2, waterGoal: 8, substances: null, substancesSkipped: false,
  };
  const state = (p: PleaseInput, k: string) => pleaseTiles(p).find((t) => t.key === k)!.state;

  it('reads what the app already knows', () => {
    expect(state(base, 'food')).toBe('low');
    expect(state(base, 'sleep')).toBe('low');
    expect(state(base, 'move')).toBe('low');
    expect(state(base, 'water')).toBe('low');
    expect(state(base, 'pain')).toBe('unknown');
    expect(state({ ...base, painOnMap: true }, 'pain')).toBe('low');
  });

  it('treats an untracked food card as not logged, not as low', () => {
    expect(state({ ...base, meals: null }, 'food')).toBe('unknown');
  });

  it('keeps substances optional, and never in the "running low on" words', () => {
    expect(state({ ...base, substancesSkipped: true }, 'subs')).toBe('unknown');
    expect(state({ ...base, substances: ['None'] }, 'subs')).toBe('ok');
    expect(state({ ...base, substances: ['Alcohol'] }, 'subs')).toBe('low');
    expect(pleaseTiles(base).find((t) => t.key === 'subs')!.word).toBeUndefined();
  });
});
