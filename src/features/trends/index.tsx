import type { FeatureManifest } from '../../app/featureTypes';
import { TrendsIcon } from '../../ui/icons';
import { TrendsScreen } from './TrendsScreen';

// Trends tab. Food patterns are built (see claude/trends-food-spec.md);
// mood, sleep, stiffness, and energy come later.
export const trendsFeature: FeatureManifest = {
  id: 'trends',
  title: 'Trends',
  nav: { label: 'Trends', icon: TrendsIcon, path: '/trends', order: 20 },
  routes: [{ path: '/trends', element: <TrendsScreen /> }],
};
