import type { FeatureManifest } from '../../app/featureTypes';
import { ComingSoon } from '../../ui/ComingSoon';
import { FoodIcon } from '../../ui/icons';

// The Food tab is still a placeholder. The Food card on Today lives in this folder (FoodCard.tsx).
export const foodFeature: FeatureManifest = {
  id: 'food',
  title: 'Food',
  nav: { label: 'Food', icon: FoodIcon, path: '/food', order: 40 },
  routes: [
    {
      path: '/food',
      element: (
        <ComingSoon
          title="Food"
          icon={FoodIcon}
          blurb="Meal ideas and recipes aimed at less bloat and inflammation."
        />
      ),
    },
  ],
};
