// Your goals: connects the feature to the app's shared data layer.
import { useMemo } from 'react';
import { data, useGoalPrefs } from '../../data';
import type { GoalPrefs, GoalStore } from './types';

/**
 * The GoalStore the goal files expect, backed by the data layer.
 * The data layer already knows who the current user is, so the userId
 * passed in is only checked, never used to read someone else's picks.
 */
export const goalStore: GoalStore = {
  async getPrefs(userId) {
    if (userId !== data.getUserId()) return null;
    const r = await data.getGoalPrefs();
    return r ? { userId: r.userId, goals: r.goals, updatedAt: r.updatedAt } : null;
  },
  async savePrefs(prefs) {
    if (prefs.userId !== data.getUserId()) throw new Error('Can only save goals for the current user.');
    await data.saveGoalPrefs(prefs.goals);
  },
};

/**
 * Your goals picks. undefined while loading, null if not picked yet.
 * The object only changes when picks are saved again.
 */
export function useGoals(): GoalPrefs | null | undefined {
  const r = useGoalPrefs();
  return useMemo(
    () => (r ? { userId: r.userId, goals: r.goals, updatedAt: r.updatedAt } : r),
    [r],
  );
}
