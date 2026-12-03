import { afterEach, describe, expect, it, vi } from 'vitest';
import { _resetRegistry, getGoal, isGoalOn, listGoals, registerGoal } from './registry';
import { saveGoalPicks } from './saveGoals';
import type { GoalPrefs, GoalStore } from './types';

afterEach(() => _resetRegistry());

const goal = (id: string, order: number, onEnable?: (u: string) => Promise<void>) =>
  registerGoal({ id, label: id, icon: '*', description: '', order, onEnable });

describe('goal registry', () => {
  it('lists goals in order and refuses duplicates', () => {
    goal('b', 2);
    goal('a', 1);
    expect(listGoals().map((g) => g.id)).toEqual(['a', 'b']);
    expect(() => goal('a', 3)).toThrow();
    expect(getGoal('b')?.order).toBe(2);
  });

  it('only counts a goal as on when it is picked AND registered', () => {
    goal('water', 1);
    const prefs: GoalPrefs = { userId: 'u', goals: ['water', 'sleep'], updatedAt: '' };
    expect(isGoalOn(prefs, 'water')).toBe(true);
    expect(isGoalOn(prefs, 'sleep')).toBe(false);
    expect(isGoalOn(null, 'water')).toBe(false);
  });
});

describe('saveGoalPicks', () => {
  it('saves picks and runs onEnable only for newly turned-on goals', async () => {
    const water = vi.fn(async () => {});
    const sleep = vi.fn(async () => {});
    goal('water', 1, water);
    goal('sleep', 2, sleep);
    let saved: GoalPrefs | null = null;
    const store: GoalStore = {
      getPrefs: async () => saved,
      savePrefs: async (p) => {
        saved = p;
      },
    };
    await saveGoalPicks(store, 'u', ['water', 'sleep'], ['sleep']);
    expect(saved).toMatchObject({ userId: 'u', goals: ['water', 'sleep'] });
    expect(water).toHaveBeenCalledWith('u');
    expect(sleep).not.toHaveBeenCalled();
  });
});
