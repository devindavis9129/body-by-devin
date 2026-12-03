import type { FeatureManifest } from '../../app/featureTypes';
import { YourGoalsScreen } from './GoalSetup';

/** Settings > Your goals. No nav tab. */
export const goalsFeature: FeatureManifest = {
  id: 'goals',
  title: 'Your goals',
  routes: [{ path: '/settings/goals', element: <YourGoalsScreen /> }],
};
