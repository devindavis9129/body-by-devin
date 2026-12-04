import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { data } from '../../data';
import { ZONE_IDS, daysSinceWorked, stretchStatus, todaysFocus } from '../bodymap';
import { bodyMapStore } from '../bodymap/data';
import { logMovement, removeMovement } from './data';
import { cardioParts, workedZones } from './movement';
import { suggest } from './suggest';

const cardio = (activity: string, minutes: number) => ({ type: 'cardio' as const, activity, minutes, bodyParts: [] });

describe('cardio on the body map', () => {
  it('counts runs, bike rides, and the elliptical at 20+ minutes, but not walks or chores', () => {
    expect(cardioParts(cardio('Run', 25))).toEqual(['quads', 'hamstrings', 'calves', 'glutes']);
    expect(cardioParts(cardio('Run', 15))).toEqual([]);
    expect(cardioParts(cardio('Walk', 60))).toEqual([]);
    expect(cardioParts(cardio('Chores', 45))).toEqual([]);
    expect(cardioParts(cardio('Basketball', 45))).toEqual([]);
    expect(workedZones([cardio('Elliptical', 30)]).sort()).toEqual(['arms', 'calves', 'glutes', 'quads']);
    expect(workedZones([cardio('Bike', 20)]).sort()).toEqual(['calves', 'glutes', 'quads']);
  });

  it('marks legs as worked after a logged run, and undoes it when removed', async () => {
    const date = '2026-12-04';
    const e = await logMovement({ date, type: 'cardio', activity: 'Run', minutes: 25, bodyParts: [] });
    const w = (await data.listWorkouts(date)).find((x) => x.source === 'movement');
    expect(w?.zones.sort()).toEqual(['calves', 'glutes', 'hamstrings', 'quads']);
    await removeMovement(e);
    expect((await data.listWorkouts(date)).find((x) => x.source === 'movement')).toBeUndefined();
  });
});

describe('stretched layer', () => {
  it('groups days since stretched into fresh, ok, due, and none', () => {
    expect([0, 2, 3, 4, 5, 9, null].map(stretchStatus)).toEqual(['fresh', 'fresh', 'ok', 'ok', 'due', 'due', 'none']);
  });

  it('reads stretches from Movement entries as body map zones', async () => {
    const e = await logMovement({ date: '2026-12-01', type: 'stretch', activity: '', minutes: 10, bodyParts: ['hips', 'hamstrings', 'lats'] });
    const st = await bodyMapStore.getStretches!(data.getUserId(), '2026-11-04');
    expect(st).toEqual([{ date: '2026-12-01', zones: ['hips', 'hamstrings', 'back'] }]);
    expect(daysSinceWorked(st, '2026-12-07').hips).toBe(6);
    await removeMovement(e);
  });

  it('adds areas not stretched in 5+ days to Stretch, hips and shoulders first', () => {
    const none = daysSinceWorked([]);
    const stretchDays = { ...none, calves: 6, hips: 7, shoulders: 1 };
    const f = todaysFocus(none, {}, stretchDays);
    expect(f.stretch).toEqual(['hips', 'calves']);
    expect(todaysFocus(none, {}).stretch).toEqual([]);
  });

  it('has For you today loosen up what is due for a stretch', () => {
    const none = daysSinceWorked([]);
    const s = suggest({ checkIns: {}, days: none, bloat: null, mood: null, stretchDays: { ...none, hips: 6, calves: 8 } });
    expect(s.goals[0]).toEqual({ kind: 'loosen', parts: ['hips', 'calves'] });
    expect(s.reasons).toContain('Hips: 6 days since stretched');
    expect(ZONE_IDS.length).toBe(11);
  });
});
