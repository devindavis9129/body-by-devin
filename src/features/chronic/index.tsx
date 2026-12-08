import type { FeatureManifest } from '../../app/featureTypes';
import { ReportScreen } from './ReportScreen';

/** Ease chronic pain: the doctor report screen. The Today card and goal live in this folder too. */
export const chronicFeature: FeatureManifest = {
  id: 'chronic',
  title: 'Pain report',
  routes: [{ path: '/report/pain', element: <ReportScreen /> }],
};
