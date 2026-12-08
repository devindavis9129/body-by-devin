import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { BODY_PART_ID_LIST, type BodyCheckIn, type ZoneId } from '../../data';
import { daysSinceWorked } from '../bodymap';
import { AREA_ORDER, MOVES, ROUTINES, getMove, getRoutine } from './library';
import { logLines, resolveSteps, swapKey, swapOptions } from './routine';
import { suggest, type MoveContext } from './suggest';

const noData = (): MoveContext => ({ checkIns: {}, days: daysSinceWorked([]), bloat: null, mood: null });
const checkIn = (zone: ZoneId, feel: BodyCheckIn['feel']): BodyCheckIn => ({
  id: zone, userId: 'u', createdAt: '', updatedAt: '', date: '2026-12-03', zone, fine: false, feel, followUps: {}, savedAt: '',
});

describe('move library', () => {
  it('has unique moves with real body parts and 2 or 3 how-to tips', () => {
    expect(new Set(MOVES.map((m) => m.id)).size).toBe(MOVES.length);
    for (const m of MOVES) {
      expect(m.parts.length).toBeGreaterThan(0);
      m.parts.forEach((p) => expect(BODY_PART_ID_LIST).toContain(p));
      expect(m.howTo.length).toBeGreaterThanOrEqual(2);
      expect(m.howTo.length).toBeLessThanOrEqual(3);
    }
  });

  it('gives every area at least 3 swap options', () => {
    for (const a of AREA_ORDER) expect(MOVES.filter((m) => m.area === a).length).toBeGreaterThanOrEqual(3);
  });

  it('only uses moves that exist, in all 3 versions of every routine', () => {
    for (const r of ROUTINES) {
      expect(r.versions).toHaveLength(3);
      for (const v of r.versions) {
        expect(v.steps.length).toBeGreaterThan(2);
        v.steps.forEach((st) => expect(getMove(st.moveId), `${r.id}: ${st.moveId}`).toBeDefined());
      }
    }
  });
});

describe('routine rules', () => {
  const hips = getRoutine('hip-opener')!;

  it('applies saved swaps, then this visit\'s swaps on top', () => {
    const saved = { [swapKey('hip-opener', 0, 0)]: 'frog-stretch' };
    const steps = resolveSteps(hips, 0, saved, { 1: 'pigeon' });
    expect(steps[0]).toMatchObject({ swapped: true, move: { id: 'frog-stretch' }, dose: '1 min' });
    expect(steps[1]).toMatchObject({ swapped: true, move: { id: 'pigeon' } });
    expect(steps[2]).toMatchObject({ swapped: false, move: { id: 'butterfly' } });
  });

  it('offers same-area swaps without the current move, or another area', () => {
    const fig4 = getMove('figure-4')!;
    const same = swapOptions(fig4);
    expect(same.every((m) => m.area === 'hips' && m.id !== 'figure-4')).toBe(true);
    expect(swapOptions(fig4, 'core').every((m) => m.area === 'core')).toBe(true);
  });

  it('splits a log into Weights and Stretch lines that add up to the total', () => {
    const moves = ['glute-bridge', 'cossack-squat', 'figure-4'].map((id) => getMove(id)!);
    const lines = logLines(moves, 20);
    expect(lines).toEqual([
      { type: 'weights', minutes: 15, bodyParts: ['glutes', 'hamstrings', 'hips', 'quads'] },
      { type: 'stretch', minutes: 5, bodyParts: ['hips', 'glutes'] },
    ]);
    expect(logLines([getMove('figure-4')!], 10)).toEqual([{ type: 'stretch', minutes: 10, bodyParts: ['hips', 'glutes'] }]);
    expect(logLines([], 10)).toEqual([]);
    const small = logLines(moves, 5);
    expect(small[0].minutes + small[1].minutes).toBe(5);
  });
});

describe('for you today', () => {
  it('loosens up hips and shoulders at the middle level when there is nothing to go on', () => {
    const s = suggest(noData());
    expect(s).toMatchObject({ level: 1, goals: [{ kind: 'loosen', parts: ['hips', 'shoulders'] }], avoid: [] });
  });

  it('loosens up whatever feels stiff', () => {
    const s = suggest({ ...noData(), checkIns: { shoulders: checkIn('shoulders', { stiff: 'moderate' }) } });
    expect(s.goals[0]).toEqual({ kind: 'loosen', parts: ['shoulders'] });
    expect(s.reasons[0]).toMatch(/Shoulders feels stiff/);
  });

  it('goes to floor on a rough day and never suggests ceiling', () => {
    expect(suggest({ ...noData(), bloat: 5 }).level).toBe(0);
    expect(suggest({ ...noData(), mood: 1 }).level).toBe(0);
    expect(suggest({ ...noData(), mood: 5, bloat: 1 }).level).toBe(1);
  });

  it('leaves out anything that hurts', () => {
    const s = suggest({ ...noData(), checkIns: { hips: checkIn('hips', { pain: 'mild' }) } });
    expect(s.level).toBe(0);
    expect(s.avoid).toEqual(['hips']);
    expect(s.reasons.join(' ')).toMatch(/Hips hurts today/);
  });

  it('builds strength where it has been a while', () => {
    const days = daysSinceWorked([{ id: 'w', userId: 'u', createdAt: '', updatedAt: '', date: '2026-11-27', zones: ['shoulders', 'back'], source: 't' }], '2026-12-03');
    const s = suggest({ ...noData(), days });
    expect(s.goals).toContainEqual({ kind: 'strength', parts: ['shoulders', 'upper-back', 'lats', 'lower-back'] });
    expect(s.reasons.join(' ')).toMatch(/6 days since worked/);
  });

  it('works around chronic pain spots by today\'s rating', () => {
    const back = (pain: number | null, flare = false) => ({ zone: 'back' as const, label: 'Lower back', pain, flare });
    const rough = suggest({ ...noData(), chronic: [back(8)] });
    expect(rough.level).toBe(0);
    expect(rough.avoid).toContain('lower-back');
    expect(rough.reasons.join(' ')).toMatch(/Lower back is at 8 today/);
    expect(suggest({ ...noData(), chronic: [back(2, true)] }).avoid).toContain('lower-back');
    const mid = suggest({ ...noData(), chronic: [back(5)] });
    expect(mid.level).toBe(1);
    expect(mid.goals[0]).toMatchObject({ kind: 'loosen' });
    expect(mid.goals[0].parts).toContain('lower-back');
    const good = suggest({ ...noData(), chronic: [back(2)] });
    expect(good.goals.some((g) => g.kind === 'strength' && g.parts.includes('lower-back'))).toBe(true);
    expect(good.reasons.join(' ')).toMatch(/good day for gentle strength/);
  });
});
