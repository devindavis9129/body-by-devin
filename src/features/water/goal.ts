import { registerGoal, PLANNED_GOAL_IDS } from '../goals/registry';
import { ensureWaterSettings } from './data';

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
  // Saves the 8 x 8 oz defaults, unless settings already exist.
  onEnable: async (userId) => {
    await ensureWaterSettings(userId);
  },
});
