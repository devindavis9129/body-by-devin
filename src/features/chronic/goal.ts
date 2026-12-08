import { registerGoal, PLANNED_GOAL_IDS } from '../goals/registry';
import { ChronicSettings } from './ChronicSettings';

/** Ease chronic pain (Dec 8, 2026). On: Today shows the Chronic pain card. */
registerGoal({
  id: PLANNED_GOAL_IDS.chronicPain,
  label: 'Ease chronic pain',
  icon: '🩹',
  description: 'Rate your trouble spots 0 to 10, spot what helps, and make a report for your doctor.',
  order: 18,
  SettingsScreen: ChronicSettings,
});
