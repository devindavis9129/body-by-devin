// Reminders: check-ins (morning, noon, evening), your own reminders, and check-backs
// from other features. See claude/reminders-spec.md.
import type { FeatureManifest } from '../../app/featureTypes';
import { BellIcon } from '../../ui/icons';
import { RemindersScreen } from './RemindersScreen';

export const remindersFeature: FeatureManifest = {
  id: 'reminders',
  title: 'Reminders',
  nav: { label: 'Reminders', icon: BellIcon, path: '/reminders', order: 60 },
  routes: [{ path: '/reminders', element: <RemindersScreen /> }],
};
