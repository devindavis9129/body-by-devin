import type { FeatureManifest } from '../../app/featureTypes';
import { ComingSoon } from '../../ui/ComingSoon';
import { MoveIcon } from '../../ui/icons';

// Placeholder. Replace ComingSoon with this feature's real screens when it's built.
export const moveFeature: FeatureManifest = {
  id: 'move',
  title: 'Move',
  nav: { label: 'Move', icon: MoveIcon, path: '/move', order: 30 },
  routes: [
    {
      path: '/move',
      element: (
        <ComingSoon
          title="Move"
          icon={MoveIcon}
          blurb="A library of mobility and movement routines you can follow along with."
        />
      ),
    },
  ],
};
