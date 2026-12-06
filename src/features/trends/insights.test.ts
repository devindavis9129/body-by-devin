import { describe, expect, it } from 'vitest';
import { daysBefore } from './foodPatterns';
import { findInsights } from './insights';

const TODAY = '2026-12-05';
const day = (i: number) => daysBefore(TODAY, i);
const log = (date: string, feel: Record<string, number>) =>
  ({ date, feel, gutTags: [], feelUpdates: [], mood: null, stiffness: null, bloat: null }) as never;
const meal = (date: string, tags: string[]) => ({ date, tags, portion: 'regular' }) as never;
const base = { meals: [], movement: [], runs: [], water: [], waterGoalMl: null, mind: [], movementTracked: false, logs: [] };

describe('findInsights', () => {
  it('flags a food that goes with a rough gut', () => {
    const logs = [];
    const meals = [];
    for (let i = 0; i < 10; i++) {
      const dairy = i < 5;
      meals.push(meal(day(i), dairy ? ['dairy'] : ['veggies']));
      logs.push(log(day(i), { gut: dairy ? (i === 0 ? 1 : 4) : 1 }));
    }
    const out = findInsights({ ...base, logs, meals }, TODAY);
    const dairy = out.find((i) => i.key === 'food:dairy>gut');
    expect(dairy).toMatchObject({ kind: 'off', text: 'Days with dairy, Gut was rough 4 of 5 times. Otherwise, 0 of 5.' });
    expect(out[0].key).toBe('food:dairy>gut');
  });

  it('flags things that go with feeling better, using the next day when that fits', () => {
    const logs = [];
    const movement = [];
    for (let i = 0; i < 12; i++) {
      const moved = i % 2 === 1; // the day before even days
      if (moved) movement.push({ date: day(i), type: 'cardio', minutes: 30 } as never);
      // Stiffness the next day (i - 1) is low after moving, high otherwise.
      if (i > 0) logs.push(log(day(i - 1), { stiffness: moved ? 1 : 4 }));
    }
    const out = findInsights({ ...base, logs, movement, movementTracked: true }, TODAY);
    expect(out.find((i) => i.key === 'move:20>stiffness')).toMatchObject({
      kind: 'good',
      text: expect.stringMatching(/^The day after 20\+ minutes of movement, Stiffness was rough 0 of 6 times/),
    });
  });

  it('needs 4 days on each side and a 30-point gap', () => {
    const logs = [0, 1, 2, 3, 4, 5].map((i) => log(day(i), { gut: i < 3 ? 4 : 1 }));
    const meals = [0, 1, 2, 3, 4, 5].map((i) => meal(day(i), i < 3 ? ['dairy'] : ['veggies']));
    expect(findInsights({ ...base, logs, meals }, TODAY).filter((i) => i.key.startsWith('food:dairy'))).toEqual([]);
  });

  it('leaves out days where the choice is unknown (no meals logged)', () => {
    const logs = Array.from({ length: 10 }, (_, i) => log(day(i), { gut: 4 }));
    expect(findInsights({ ...base, logs }, TODAY)).toEqual([]);
  });
});

describe('findInsights: sleep (Dec 5)', () => {
  it('reads tapped sleep factors as "Nights with ..."', () => {
    const logs = [];
    for (let i = 0; i < 10; i++) {
      const screens = i < 5;
      logs.push({ ...(log(day(i), { sleep: screens ? 1 : 4 }) as object), bedtime: '23:00', wakeTime: '07:00', sleepHours: 8, sleepFactors: screens ? ['screens'] : [] } as never);
    }
    const out = findInsights({ ...base, logs }, TODAY);
    expect(out.find((i) => i.key === 'sleep:screens>sleep')?.text).toBe('Nights with screens in bed, Sleep was rough 5 of 5 times. Otherwise, 0 of 5.');
  });
});

describe('findInsights: sick days (Dec 6)', () => {
  it('leaves sick days out', () => {
    const logs = [];
    for (let i = 0; i < 10; i++) {
      const screens = i < 5;
      logs.push({ ...(log(day(i), { sleep: screens ? 1 : 4 }) as object), bedtime: '23:00', wakeTime: '07:00', sleepHours: 8, sleepFactors: screens ? ['screens'] : [], sick: i < 2 ? { symptoms: [], level: '', better: false } : null } as never);
    }
    const out = findInsights({ ...base, logs }, TODAY);
    expect(out.find((i) => i.key === 'sleep:screens>sleep')).toBeUndefined();
  });
});
