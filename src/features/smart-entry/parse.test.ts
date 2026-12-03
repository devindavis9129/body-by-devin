import { describe, expect, it } from 'vitest';
import { parseEntry, type Found } from './parse';

const kinds = (f: Found[]) => f.map((x) => x.kind);
const get = <K extends Found['kind']>(f: Found[], k: K) => f.filter((x) => x.kind === k) as Extract<Found, { kind: K }>[];

describe('parseEntry', () => {
  it('turns Movement text into a workout', () => {
    const f = parseEntry('Legs and core, pretty hard', 'movement');
    expect(get(f, 'workout')[0]).toEqual({
      kind: 'workout',
      zones: ['core', 'quads', 'hamstrings', 'glutes', 'calves'],
      intensity: 'hard',
    });
  });

  it('knows activities in any box', () => {
    expect(get(parseEntry('Ran 3 miles before work!', 'other'), 'workout')[0].zones).toEqual([
      'quads',
      'hamstrings',
      'glutes',
      'calves',
    ]);
    expect(get(parseEntry('walked the dog', 'movement'), 'workout')[0].intensity).toBe('light');
  });

  it("doesn't call a plain area name a workout outside Movement", () => {
    expect(parseEntry('Got my legs waxed', 'other')).toEqual([]);
    expect(get(parseEntry('worked chest at the gym', 'other'), 'workout')[0].zones).toEqual(['chest']);
  });

  it('finds how areas feel, with levels', () => {
    const f = parseEntry("My hip is really sore and my neck is a little tight. Lower back hurts.", 'other');
    expect(get(f, 'feel')).toEqual([
      { kind: 'feel', zone: 'hips', feel: { sore: 'moderate' } },
      { kind: 'feel', zone: 'neck', feel: { stiff: 'mild' } },
      { kind: 'feel', zone: 'back', feel: { pain: 'mild' } },
    ]);
    expect(kinds(f)).not.toContain('workout');
  });

  it('keeps a workout and a sore spot apart', () => {
    const f = parseEntry('squats and lunges, knees fine but glutes are killing me', 'movement');
    expect(get(f, 'workout')[0].zones).toEqual(['quads', 'glutes', 'hamstrings']);
    expect(get(f, 'feel')).toEqual([{ kind: 'feel', zone: 'glutes', feel: { pain: 'bad' } }]);
  });

  it('ignores "no pain" and "didn\'t run"', () => {
    expect(parseEntry('No pain in my shoulder today', 'other')).toEqual([]);
    expect(parseEntry("Didn't run today", 'movement')).toEqual([]);
  });

  it('adds up cups of water', () => {
    expect(get(parseEntry('Drank 2 cups of water at lunch and a glass of water later', 'other'), 'water')).toEqual([
      { kind: 'water', cups: 3, ml: 0 },
    ]);
    expect(parseEntry('2 cups of coffee', 'other')).toEqual([]);
  });

  it('reads bloat', () => {
    expect(get(parseEntry('super bloated after dinner', 'other'), 'bloat')[0].value).toBe(4);
    expect(get(parseEntry('a little bloated', 'other'), 'bloat')[0].value).toBe(2);
    expect(get(parseEntry('felt bloated', 'other'), 'bloat')[0].value).toBe(3);
    expect(get(parseEntry('not bloated at all today', 'other'), 'bloat')[0].value).toBe(1);
    expect(get(parseEntry('extremely bloated', 'other'), 'bloat')[0].value).toBe(5);
  });

  it('keeps a workout and pain apart across "even though"', () => {
    const f = parseEntry('Finished the run even though my lower back hurts', 'other');
    expect(kinds(f)).toEqual(['workout', 'feel']);
    expect(get(f, 'feel')[0]).toEqual({ kind: 'feel', zone: 'back', feel: { pain: 'mild' } });
  });

  it('only counts "day" as training in "leg day" and the like', () => {
    expect(parseEntry('Long day, legs tired', 'other')).toEqual([]);
    expect(get(parseEntry('leg day!', 'other'), 'workout')[0].zones).toEqual(['quads', 'hamstrings', 'glutes', 'calves']);
  });

  it('finds other spots like knees and feet, never as workouts', () => {
    const f = parseEntry('Left knee hurts after the run and my feet are a little sore', 'movement');
    expect(get(f, 'spot')).toEqual([
      { kind: 'spot', spot: 'knees', feel: { pain: 'mild' } },
      { kind: 'spot', spot: 'feet', feel: { sore: 'mild' } },
    ]);
    expect(get(f, 'workout')[0].zones).toEqual(['quads', 'hamstrings', 'glutes', 'calves']);
    expect(get(parseEntry('bad headache today', 'other'), 'spot')).toEqual([
      { kind: 'spot', spot: 'head', feel: { pain: 'bad' } },
    ]);
    expect(get(parseEntry('wrist is stiff', 'other'), 'spot')[0].spot).toBe('wrists');
    expect(get(parseEntry('knee is not too bad and a little sore', 'other'), 'spot')[0].feel).toEqual({ sore: 'mild' });
  });

  it('counts water bottles and amounts', () => {
    const w = (t: string) => get(parseEntry(t, 'other'), 'water')[0];
    expect(w('a bottle of water')).toEqual({ kind: 'water', cups: 0, ml: 500 });
    expect(w('2 big bottles of water')).toEqual({ kind: 'water', cups: 0, ml: 2000 });
    expect(w('20 oz of water and a cup of water')).toEqual({ kind: 'water', cups: 1, ml: 591 });
    expect(w('drank 1.5 liters of water')).toEqual({ kind: 'water', cups: 0, ml: 1500 });
  });

  it("doesn't mistake 'came back' for the back", () => {
    expect(parseEntry('came back home and it hurts to think about work', 'other')).toEqual([]);
  });
});
