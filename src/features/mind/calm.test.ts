import { describe, expect, it } from 'vitest';
import { nostrilPhases, phasesFor, SIDE_CUE } from './breath';
import { GROUND_STEPS, SCAN_AREAS, scanToBodyMap } from './calm';

describe('alternate nostril', () => {
  it('goes in left, out right, in right, out left, with the hold after each in-breath', () => {
    const p = nostrilPhases(phasesFor('deep', { in: 4, hold: 0, out: 6 }));
    expect(p.map((x) => `${x.kind}${x.side}`)).toEqual(['inL', 'holdL', 'outR', 'inR', 'holdR', 'outL']);
    for (const x of p) expect(SIDE_CUE[`${x.kind}${x.side}`]).toBeTruthy();
    expect(nostrilPhases(phasesFor('std', { in: 4, hold: 0, out: 6 }))).toHaveLength(4);
  });
});

describe('5-4-3-2-1', () => {
  it('counts down 5 to 1 in full and 3 to 1 in quick', () => {
    expect(GROUND_STEPS.full.map((s) => s.n)).toEqual([5, 4, 3, 2, 1]);
    expect(GROUND_STEPS.quick.map((s) => s.n)).toEqual([3, 2, 1]);
  });
});

describe('body scan to body map', () => {
  it('has 13 standard areas starting at the feet, and 5 quick ones', () => {
    expect(SCAN_AREAS.standard).toHaveLength(13);
    expect(SCAN_AREAS.standard[0].parts).toEqual(['feet']);
    expect(SCAN_AREAS.quick).toHaveLength(5);
  });

  it('logs Tight and Sore on body map areas only, never feet or face, and skips Loose', () => {
    const std = SCAN_AREAS.standard;
    const at = (name: string) => std.findIndex((a) => a.name === name);
    const r = scanToBodyMap('standard', { [at('Your feet')]: 'tight', [at('Your shoulders')]: 'tight', [at('Your hips')]: 'sore', [at('Your neck')]: 'loose', [at('Your face and jaw')]: 'sore' });
    expect(r).toEqual({ tight: ['shoulders'], sore: ['hips'] });
  });

  it('marks every zone in a quick-scan group', () => {
    expect(scanToBodyMap('quick', { 0: 'sore' }).sore.sort()).toEqual(['calves', 'hamstrings', 'quads']);
  });
});
