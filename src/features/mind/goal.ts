import { registerGoal, PLANNED_GOAL_IDS } from '../goals/registry';

/**
 * Coping skills goal. The Mind tab stays in the bottom bar either way;
 * this only turns on nudges, like How I feel suggesting a skill on a rough day.
 */
registerGoal({
  id: PLANNED_GOAL_IDS.copingSkills,
  label: 'Coping skills',
  icon: '🧠',
  description: 'Quick tools for stress and rough days. How I feel suggests one when it might help.',
  order: 16,
});
