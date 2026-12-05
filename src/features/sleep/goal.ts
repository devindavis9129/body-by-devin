import { registerGoal, PLANNED_GOAL_IDS } from '../goals/registry';
import { SleepSettings } from './SleepSettings';

/** Sleep's entry in the goal picker. On: Today shows the Sleep card. Off: the plain "Hours slept" box. */
registerGoal({
  id: PLANNED_GOAL_IDS.sleep,
  label: 'Sleep better',
  icon: '🌙',
  description: 'Log bedtime and wake time, spot what gets in the way, and get tips that work.',
  order: 17,
  SettingsScreen: SleepSettings,
});
