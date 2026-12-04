import type { FeatureManifest } from '../../app/featureTypes';
import { FoodIcon } from '../../ui/icons';
import { FoodHome } from './FoodHome';
import { RecipeScreen } from './RecipeScreen';
import { SavedMealsScreen } from './SavedMealsScreen';

// The Food tab: recipes, saved meals, and habits. The Food card on Today lives in this folder too (FoodCard.tsx).
export const foodFeature: FeatureManifest = {
  id: 'food',
  title: 'Food',
  nav: { label: 'Food', icon: FoodIcon, path: '/food', order: 40 },
  routes: [
    { path: '/food', element: <FoodHome /> },
    { path: '/food/saved', element: <SavedMealsScreen /> },
    { path: '/food/r/:id', element: <RecipeScreen /> },
  ],
};
