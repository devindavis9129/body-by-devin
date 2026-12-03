import type { FeatureManifest } from '../../app/featureTypes';
import { SettingsScreen } from './SettingsScreen';

/** Settings, backup, and the about note. No nav tab; reached from Today. */
export const settingsFeature: FeatureManifest = {
  id: 'settings',
  title: 'Settings',
  routes: [{ path: '/settings', element: <SettingsScreen /> }],
};
