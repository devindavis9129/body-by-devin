import { registerGoal, PLANNED_GOAL_IDS } from '../goals/registry';
import { FeelItemsSettings } from './FeelItemsSettings';

/**
 * Feel better's entry in the goal picker. When it's on, Today shows the
 * How I feel card (chips). Off: the older Mood and Bloat sliders.
 */
registerGoal({
  id: PLANNED_GOAL_IDS.feelBetter,
  label: 'Feel better',
  icon: '🌿',
  description: 'Quick daily check on mood, energy, stress, gut and more. You pick what to track.',
  order: 15,
  SettingsScreen: FeelItemsSettings,
});
