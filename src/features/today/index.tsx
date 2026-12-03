import type { FeatureManifest } from '../../app/featureTypes';
import { SunIcon } from '../../ui/icons';
import { TodayScreen } from './TodayScreen';
import { DayScreen } from './DayScreen';

export const todayFeature: FeatureManifest = {
  id: 'today',
  title: 'Today',
  nav: {
    label: 'Today',
    icon: SunIcon,
    path: '/today',
    order: 10,
    alsoActiveOn: ['/day/', '/history', '/settings', '/sources', '/water'],
  },
  routes: [
    { path: '/today', element: <TodayScreen /> },
    { path: '/day/:date', element: <DayScreen /> },
  ],
};
