import type { FeatureManifest } from '../../app/featureTypes';
import { ComingSoon } from '../../ui/ComingSoon';
import { MoveIcon } from '../../ui/icons';

// The Move tab is still a placeholder; the Movement library chat replaces ComingSoon.
// The Movement card on Today lives in this folder too (MovementCard.tsx).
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
