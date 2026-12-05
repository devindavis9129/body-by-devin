import { describe, expect, it } from 'vitest';
import type { MindSession } from '../../data';
import { needsFor, suggestSkills } from './suggest';

const TODAY = '2026-12-05';
let n = 0;
const session = (skillId: string, helped: MindSession['helped'], date = '2026-12-01'): MindSession =>
  ({ id: `s${n++}`, userId: 'u', date, skillId, minutes: 3, completed: true, helped, feelings: [], note: '', details: {} }) as unknown as MindSession;

describe('How I feel → Mind suggestions', () => {
  it('nothing on an okay day', () => {
    expect(needsFor({ mood: 3, stress: 3, energy: 4 })).toEqual([]);
    expect(suggestSkills({ mood: 4, stress: 2 }, [], [], TODAY)).toEqual([]);
  });

  it('rough end triggers: mood 1-2, stress 4-5', () => {
    expect(needsFor({ mood: 2 }).map((x) => x.id)).toEqual(['mood']);
    expect(needsFor({ stress: 4 }).map((x) => x.id)).toEqual(['stress']);
    expect(needsFor({ stress: 3, mood: 3 })).toEqual([]);
  });

  it('low mood plus high stress is a wave, not two separate needs', () => {
    expect(needsFor({ mood: 1, stress: 5 }).map((x) => x.id)).toEqual(['wave']);
  });

  it('gut and stiffness never trigger', () => {
    expect(needsFor({ gut: 5, stiffness: 5 })).toEqual([]);
  });

  it('two picks while still learning', () => {
    const picks = suggestSkills({ stress: 5 }, [], [], TODAY);
    expect(picks.map((p) => p.skillId)).toEqual(['lx', 'da']);
    expect(picks[0].reason).toBe('Stress is high');
  });

  it('a skill that helped before moves to the top, and alone once it helped twice', () => {
    const once = suggestSkills({ stress: 5 }, [session('g', 'yes')], [], TODAY);
    expect(once.map((p) => p.skillId)).toEqual(['g', 'lx']);
    const twice = suggestSkills({ stress: 5 }, [session('g', 'yes'), session('g', 'yes')], [], TODAY);
    expect(twice.map((p) => p.skillId)).toEqual(['g']);
  });

  it('skips a skill last rated "Not really" in the past 2 weeks', () => {
    const picks = suggestSkills({ stress: 5 }, [session('lx', 'no', '2026-12-04')], [], TODAY);
    expect(picks.map((p) => p.skillId)).not.toContain('lx');
    const old = suggestSkills({ stress: 5 }, [session('lx', 'no', '2026-11-01')], [], TODAY);
    expect(old.map((p) => p.skillId)).toContain('lx');
  });

  it('starter kit breaks ties', () => {
    const picks = suggestSkills({ mood: 2 }, [], ['opp'], TODAY);
    expect(picks[0].skillId).toBe('opp');
  });

  it('low sleep or energy suggests PLEASE', () => {
    expect(suggestSkills({ sleep: 1 }, [], [], TODAY).map((p) => p.skillId)).toEqual(['please']);
  });
});
