import type { FeatureManifest } from '../../app/featureTypes';
import { ComingSoon } from '../../ui/ComingSoon';
import { MindIcon } from '../../ui/icons';

// Placeholder. Replace ComingSoon with this feature's real screens when it's built.
export const mindFeature: FeatureManifest = {
  id: 'mind',
  title: 'Mind',
  nav: { label: 'Mind', icon: MindIcon, path: '/mind', order: 50 },
  routes: [
    {
      path: '/mind',
      element: (
        <ComingSoon
          title="Mind"
          icon={MindIcon}
          blurb="Quick tools for a better frame of mind, like breathing and reframes."
        />
      ),
    },
  ],
};
