import type { FeatureManifest } from '../../app/featureTypes';
import { WaterScreen } from './WaterScreen';

/** The Water screen, opened from the row on Today. No nav tab. */
export const waterFeature: FeatureManifest = {
  id: 'water',
  title: 'Water',
  routes: [{ path: '/water', element: <WaterScreen /> }],
};
