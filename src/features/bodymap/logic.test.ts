import { describe, expect, it } from 'vitest';
import {
  adviceFor, daysSinceWorked, isConcerning, todaysFocus, trainStatus, zoneStatus, ZONE_IDS,
} from './logic';
import { ZONE_ID_LIST } from '../../data/defaults';
import type { BodyCheckIn, WorkoutRecord } from './types';

const workout = (date: string, zones: WorkoutRecord['zones']): WorkoutRecord => ({
  id: date, userId: 'u', createdAt: '', updatedAt: '', date, zones, source: 'test',
});
const checkIn = (feel: BodyCheckIn['feel']): BodyCheckIn => ({
  id: 'x', userId: 'u', createdAt: '', updatedAt: '', date: '2026-12-10', zone: 'neck',
  fine: false, feel, followUps: {}, savedAt: '',
});

describe('body map rules', () => {
  it('uses the same zones as the data layer', () => {
    expect([...ZONE_IDS].sort()).toEqual([...ZONE_ID_LIST].sort());
  });

  it('counts days since each zone was worked, ignoring future dates', () => {
    const d = daysSinceWorked(
      [workout('2026-12-08', ['hips']), workout('2026-12-04', ['hips', 'core']), workout('2026-12-12', ['neck'])],
      '2026-12-10',
    );
    expect(d.hips).toBe(2);
    expect(d.core).toBe(6);
    expect(d.neck).toBeNull();
  });

  it('maps days to colors: rest, ready, heads-up, neglected', () => {
    expect([null, 0, 2, 3, 4, 5, 9].map(trainStatus)).toEqual(['none', 'rest', 'rest', 'ready', 'heads', 'neg', 'neg']);
  });

  it('shows "feeling off" over the training color', () => {
    expect(zoneStatus(5, checkIn({ stiff: 'mild' }))).toBe('hurt');
    expect(zoneStatus(5, checkIn({}))).toBe('neg');
  });

  it('only asks follow-ups for pain or anything rated bad', () => {
    expect(isConcerning({ stiff: 'moderate' })).toBe(false);
    expect(isConcerning({ sore: 'bad' })).toBe(true);
    expect(isConcerning({ pain: 'mild' })).toBe(true);
  });

  it('says rest and get checked on red flags, never stretch through them', () => {
    expect(adviceFor({ pain: 'mild' }, {})?.tone).toBe('pending');
    const safe = { kind: 0, where: 0, long: 0, move: 0, nerve: 0 };
    const ok = adviceFor({ pain: 'mild' }, safe);
    expect(ok?.tone).toBe('ok');
    expect(ok?.text).not.toMatch(/stretch/i);
    expect(ok?.cite?.sourceIds).toEqual(['hhs-pag']);
    for (const flag of [{ kind: 1 }, { where: 1 }, { long: 2 }, { nerve: 1 }]) {
      const a = adviceFor({ pain: 'mild' }, { ...safe, ...flag });
      expect(a?.tone).toBe('warn');
      expect(a?.text).toMatch(/doctor or physical therapist/);
      expect(a?.cite?.sourceIds).toEqual(['hhs-pag']);
    }
  });

  it("builds today's focus: rest beats stretch beats train", () => {
    const days = Object.fromEntries(ZONE_IDS.map((z) => [z, null])) as Record<(typeof ZONE_IDS)[number], number | null>;
    Object.assign(days, { neck: 6, hips: 4, chest: 1, core: 6 });
    const f = todaysFocus(days, { core: checkIn({ pain: 'bad' }), hips: checkIn({ stiff: 'mild' }) });
    expect(f.rest).toEqual(expect.arrayContaining(['chest', 'core']));
    expect(f.stretch).toEqual(['hips']);
    expect(f.train).toEqual(['neck']);
  });
});
