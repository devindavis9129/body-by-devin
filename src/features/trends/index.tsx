import type { FeatureManifest } from '../../app/featureTypes';
import { ComingSoon } from '../../ui/ComingSoon';
import { TrendsIcon } from '../../ui/icons';

// Placeholder. Replace ComingSoon with this feature's real screens when it's built.
export const trendsFeature: FeatureManifest = {
  id: 'trends',
  title: 'Trends',
  nav: { label: 'Trends', icon: TrendsIcon, path: '/trends', order: 20 },
  routes: [
    {
      path: '/trends',
      element: (
        <ComingSoon
          title="Trends"
          icon={TrendsIcon}
          blurb="See how sleep, bloat, stiffness, and mood change over time, and what seems to help."
        />
      ),
    },
  ],
};
