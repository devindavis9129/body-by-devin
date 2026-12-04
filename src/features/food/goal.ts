import { registerGoal, PLANNED_GOAL_IDS } from '../goals/registry';

/**
 * Eat better's entry in the goal picker. When it's on, Today shows the
 * Food card (quick taps) in place of the old "What I ate" text box.
 * No settings yet, so there's no Adjust link.
 */
registerGoal({
  id: PLANNED_GOAL_IDS.eatBetter,
  label: 'Eat better',
  icon: '🍽️',
  description: 'Track what you eat and how it makes you feel.',
  order: 30,
});
