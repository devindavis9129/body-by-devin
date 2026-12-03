import { getGoal } from './registry';
import type { GoalStore } from './types';

/**
 * Saves the user's picks and runs onEnable for any goal that was
 * just turned on (e.g. Water saves its 8 x 8 oz defaults).
 * Turning a goal off keeps that feature's data, so turning it back on
 * picks up where they left off.
 */
export async function saveGoalPicks(
  store: GoalStore,
  userId: string,
  picks: string[],
  previous: string[],
): Promise<void> {
  await store.savePrefs({ userId, goals: picks, updatedAt: new Date().toISOString() });
  const newlyOn = picks.filter((id) => !previous.includes(id));
  for (const id of newlyOn) {
    await getGoal(id)?.onEnable?.(userId);
  }
}
