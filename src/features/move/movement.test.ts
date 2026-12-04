import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { data } from '../../data';
import { BODY_PART_GROUPS, BODY_PART_LABELS, BODY_PART_ZONE } from './bodyParts';
import { addCustomCardio, logMovement, removeMovement } from './data';
import { cardioPicks, draftProblem, matchPick, totalMinutes, withCustomPick, workedZones, type Draft } from './movement';
import { BODY_PART_ID_LIST } from '../../data';

const draft = (d: Partial<Draft>): Draft => ({ type: 'cardio', activity: null, otherText: '', minutes: 20, bodyParts: [], ...d });

describe('movement rules', () => {
  it('shows every body part once, with a label and a Body Map zone', () => {
    const shown = BODY_PART_GROUPS.flatMap((g) => g.parts);
    expect(new Set(shown).size).toBe(shown.length);
    expect([...shown].sort()).toEqual([...BODY_PART_ID_LIST].sort());
    for (const p of shown) {
      expect(BODY_PART_LABELS[p]).toBeTruthy();
      expect(BODY_PART_ZONE[p]).toBeTruthy();
    }
  });

  it('says what is missing before Add', () => {
    expect(draftProblem(draft({}))).toBe('Pick what kind of cardio.');
    expect(draftProblem(draft({ activity: 'Other' }))).toBe('Type what it was.');
    expect(draftProblem(draft({ activity: 'Other', otherText: 'Basketball' }))).toBeNull();
    expect(draftProblem(draft({ activity: 'Chores' }))).toBeNull();
    expect(draftProblem(draft({ type: 'weights' }))).toBe('Pick at least one body part.');
    expect(draftProblem(draft({ type: 'stretch', bodyParts: ['hips'] }))).toBeNull();
  });

  it('adds custom cardio picks after the built-in ones, without repeats', () => {
    expect(cardioPicks(['Basketball', 'walk'])).toEqual(['Walk', 'Run', 'Bike', 'Chores', 'Basketball']);
    expect(withCustomPick(['Basketball'], 'basketball ')).toEqual(['Basketball']);
    expect(withCustomPick([], 'Swimming')).toEqual(['Swimming']);
    expect(matchPick('  basketball ', ['Walk', 'Basketball'])).toBe('Basketball');
  });

  it('counts chores in the total; on the Body Map only weights and longer runs, rides, and elliptical count', () => {
    const entries = [
      { type: 'cardio' as const, activity: 'Chores', minutes: 30, bodyParts: [] },
      { type: 'cardio' as const, activity: 'Run', minutes: 15, bodyParts: [] },
      { type: 'weights' as const, activity: '', minutes: 20, bodyParts: ['biceps' as const, 'triceps' as const, 'chest' as const] },
      { type: 'stretch' as const, activity: '', minutes: 10, bodyParts: ['hamstrings' as const] },
    ];
    expect(totalMinutes(entries)).toBe(75);
    expect(workedZones(entries).sort()).toEqual(['arms', 'chest']);
  });
});

describe('logging movement', () => {
  const date = '2026-12-03';

  it('saves each entry, updates the Body Map workout and the day total, and undoes on remove', async () => {
    const walk = await logMovement({ date, type: 'cardio', activity: 'Walk', minutes: 30, bodyParts: ['chest'] });
    expect(walk).toMatchObject({ activity: 'Walk', bodyParts: [], source: 'today', userId: 'local-user' });
    const lift = await logMovement({ date, type: 'weights', activity: 'ignored', minutes: 20, bodyParts: ['shoulders', 'biceps'] });
    expect(lift.activity).toBe('');

    const workout = (await data.listWorkouts(date)).find((w) => w.source === 'movement');
    expect(workout?.zones.sort()).toEqual(['arms', 'shoulders']);
    expect((await data.getDailyLog(date))?.movementMinutes).toBe(50);

    await removeMovement(lift);
    expect((await data.listWorkouts(date)).find((w) => w.source === 'movement')).toBeUndefined();
    expect((await data.getDailyLog(date))?.movementMinutes).toBe(30);
    await removeMovement(walk);
    expect((await data.getDailyLog(date))?.movementMinutes).toBeNull();
  });

  it('marks entries from the Move library', async () => {
    const e = await logMovement({ date, type: 'stretch', activity: '', minutes: 10, bodyParts: ['hips'], moveId: 'hip-opener' });
    expect(e).toMatchObject({ source: 'move', moveId: 'hip-opener' });
    await removeMovement(e);
  });

  it('remembers names typed through Other', async () => {
    await addCustomCardio('Basketball');
    await addCustomCardio('basketball');
    await addCustomCardio('Walk');
    expect((await data.getMovementPrefs())?.customCardio).toEqual(['Basketball']);
  });

  it('backs up movement entries and picks', async () => {
    await logMovement({ date, type: 'cardio', activity: 'Chores', minutes: 25, bodyParts: [] });
    const backup = await data.exportAll();
    expect(backup.data.movementEntries).toHaveLength(1);
    expect(backup.data.movementPrefs[0].customCardio).toEqual(['Basketball']);
    const counts = await data.importAll(JSON.parse(JSON.stringify(backup)));
    expect(counts.movementEntries).toBe(1);
    expect((await data.listMovementEntries())[0]).toMatchObject({ activity: 'Chores', minutes: 25 });
  });
});
