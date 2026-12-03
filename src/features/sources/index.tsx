import type { FeatureManifest } from '../../app/featureTypes';
import { SourcesScreen } from './SourcesScreen';

/** The trusted source list. No nav tab; reached from Settings. */
export const sourcesFeature: FeatureManifest = {
  id: 'sources',
  title: 'Sources',
  routes: [{ path: '/sources', element: <SourcesScreen /> }],
};
