import { registerGoal, PLANNED_GOAL_IDS } from '../goals/registry';

/**
 * Water's entry in the goal picker.
 * Defaults: 8 cups of 8 oz (see water.ts in this folder).
 * SettingsScreen is left empty until the Water chat builds the
 * settings screen; add it here and the "Adjust" link appears.
 */
registerGoal({
  id: PLANNED_GOAL_IDS.water,
  label: 'Drink more water',
  icon: '💧',
  description: 'Track cups through the day. Starts at 8 cups.',
  order: 10,
  // SettingsScreen: WaterSettings,
  // onEnable: (userId) => waterStore.saveSettings(defaultWaterSettings(userId)),
});
