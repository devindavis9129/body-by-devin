import type { GoalDefinition, GoalPrefs } from './types';

/**
 * The goal registry. Features call registerGoal() from their own
 * folder, so the picker never needs editing to add a goal.
 * Only register a goal once its feature is built (unbuilt goals stay hidden).
 */
const goals = new Map<string, GoalDefinition>();

export function registerGoal(def: GoalDefinition): void {
  if (goals.has(def.id)) {
    throw new Error(`Goal "${def.id}" is already registered`);
  }
  goals.set(def.id, def);
}

/** All registered goals, in picker order. */
export function listGoals(): GoalDefinition[] {
  return [...goals.values()].sort((a, b) => a.order - b.order);
}

export function getGoal(id: string): GoalDefinition | undefined {
  return goals.get(id);
}

/** Today uses this to decide whether to show a feature's card. */
export function isGoalOn(prefs: GoalPrefs | null, id: string): boolean {
  return !!prefs && prefs.goals.includes(id) && goals.has(id);
}

/**
 * Planned goal ids, reserved so feature chats use the same names.
 * Each one gets registered by its own feature chat when built.
 */
export const PLANNED_GOAL_IDS = {
  water: 'water',
  moveMore: 'move-more', // Movement library
  lessBloating: 'less-bloating', // Food + Tracker
  betterMood: 'better-mood', // Mindset tools
  eatBetter: 'eat-better', // Food and recipes
  sleep: 'sleep', // no feature chat yet
} as const;

/** For tests only. */
export function _resetRegistry(): void {
  goals.clear();
}
