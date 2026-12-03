import { registerGoal, PLANNED_GOAL_IDS } from '../goals/registry';

/**
 * Move more's entry in the goal picker. When it's on, Today shows the
 * Movement card. No settings yet, so there's no Adjust link.
 */
registerGoal({
  id: PLANNED_GOAL_IDS.moveMore,
  label: 'Move more',
  icon: '🏃',
  description: 'Log cardio, weights, and stretching.',
  order: 20,
});
