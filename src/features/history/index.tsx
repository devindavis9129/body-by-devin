import type { FeatureManifest } from '../../app/featureTypes';
import { HistoryScreen } from './HistoryScreen';

/** Past days list. No nav tab; reached from the Today screen. */
export const historyFeature: FeatureManifest = {
  id: 'history',
  title: 'History',
  routes: [{ path: '/history', element: <HistoryScreen /> }],
};
