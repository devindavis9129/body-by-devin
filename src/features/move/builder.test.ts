import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { BODY_PART_ID_LIST, data } from '../../data';
import { buildWorkout, estimateMinutes, workoutName, type BuildInput } from './builder';
import { getMove } from './library';

const base: BuildInput = { goals: [], minutes: 20, level: 1, equipment: [], seed: 7 };
const movesOf = (input: BuildInput) => buildWorkout(input).steps.map((st) => getMove(st.moveId)!);

describe('workout builder', () => {
  it('builds a full-body workout when no goals are picked, close to the time asked', () => {
    for (const minutes of [10, 20, 30, 45]) {
      const w = buildWorkout({ ...base, minutes });
      expect(w.name).toBe('Full body');
      expect(Math.abs(w.minutes - minutes)).toBeLessThanOrEqual(5);
      expect(new Set(w.steps.map((s) => s.moveId)).size).toBe(w.steps.length);
    }
  });

  it('warms up and finishes with easy stretches around the main work', () => {
    const moves = movesOf({ ...base, goals: [{ kind: 'strength', parts: ['glutes'] }] });
    expect(moves[0].kind).toBe('stretch');
    expect(moves.at(-1)!.kind).toBe('stretch');
    expect(moves.filter((m) => m.kind === 'strength').every((m) => m.parts.includes('glutes'))).toBe(true);
  });

  it('can build strength for every single body part with no equipment at the middle level', () => {
    for (const p of BODY_PART_ID_LIST) {
      const w = buildWorkout({ ...base, goals: [{ kind: 'strength', parts: [p] }] });
      expect(w.missing, p).toEqual([]);
    }
  });

  it('only uses equipment you have, and only easier moves on a floor day', () => {
    const none = movesOf({ ...base, minutes: 45, goals: [{ kind: 'full-body' }] });
    expect(none.every((m) => m.equipment === 'none')).toBe(true);
    const floor = movesOf({ ...base, level: 0, equipment: ['band', 'dumbbells', 'gym'], minutes: 45 });
    expect(floor.every((m) => m.difficulty === 0)).toBe(true);
    const gym = movesOf({ ...base, level: 2, equipment: ['gym'], minutes: 45, goals: [{ kind: 'strength', parts: ['glutes', 'lats'] }] });
    expect(gym.some((m) => m.equipment === 'gym')).toBe(true);
  });

  it('keeps gentle days to easy stretches and leaves out avoided parts', () => {
    const gentle = movesOf({ ...base, goals: [{ kind: 'gentle' }], level: 2, equipment: ['gym'] });
    expect(gentle.every((m) => m.kind === 'stretch' && m.difficulty === 0)).toBe(true);
    const avoided = movesOf({ ...base, minutes: 45, avoid: ['hips', 'glutes'] });
    expect(avoided.some((m) => m.parts.includes('hips') || m.parts.includes('glutes'))).toBe(false);
  });

  it('takes turns between goals', () => {
    const moves = movesOf({ ...base, minutes: 30, goals: [{ kind: 'strength', parts: ['biceps'] }, { kind: 'loosen', parts: ['hips'] }] });
    expect(moves.some((m) => m.kind === 'strength' && m.parts.includes('biceps'))).toBe(true);
    expect(moves.some((m) => m.kind === 'stretch' && m.parts.includes('hips'))).toBe(true);
  });

  it('builds the same workout from the same seed, and a different mix on shuffle', () => {
    const a = buildWorkout({ ...base, minutes: 30 });
    expect(buildWorkout({ ...base, minutes: 30 })).toEqual(a);
    const shuffles = [8, 9, 10, 11].map((seed) => buildWorkout({ ...base, minutes: 30, seed }).steps.map((s) => s.moveId).join());
    expect(shuffles.some((ids) => ids !== a.steps.map((s) => s.moveId).join())).toBe(true);
  });

  it('names workouts from the goals', () => {
    expect(workoutName([{ kind: 'strength', parts: ['glutes', 'biceps', 'calves'] }, { kind: 'posture' }])).toBe(
      'Strength: Glutes, Biceps +1 + Posture reset',
    );
    expect(estimateMinutes([{ moveId: 'glute-bridge', dose: '' }, { moveId: 'figure-4', dose: '' }])).toBe(5);
  });
});

describe('saved workouts', () => {
  it('saves, updates, lists, and deletes', async () => {
    const w = await data.saveWorkoutPlan({ name: 'Desk day', level: 1, minutes: 20, steps: [{ moveId: 'chin-tuck', dose: '2 x 10' }] });
    const again = await data.saveWorkoutPlan({ ...w, name: 'Desk day 2' });
    expect(again.id).toBe(w.id);
    expect((await data.listSavedWorkouts()).map((x) => x.name)).toEqual(['Desk day 2']);
    expect((await data.exportAll()).data.savedWorkouts).toHaveLength(1);
    await data.deleteSavedWorkout(w.id);
    expect(await data.listSavedWorkouts()).toEqual([]);
    await expect(data.saveWorkoutPlan({ name: ' ', level: 1, minutes: 5, steps: [] })).rejects.toThrow();
  });
});
