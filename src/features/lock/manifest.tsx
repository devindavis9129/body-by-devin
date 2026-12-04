import type { FeatureManifest } from '../../app/featureTypes';
import { LockSettings } from './LockSettings';

/** Optional 4-digit PIN that locks the whole app. Reached from Settings and the Mind tab. */
export const lockFeature: FeatureManifest = {
  id: 'lock',
  title: 'Privacy and lock',
  routes: [{ path: '/settings/lock', element: <LockSettings /> }],
};
