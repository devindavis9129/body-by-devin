import type { FeatureManifest } from '../../app/featureTypes';
import { ComingSoon } from '../../ui/ComingSoon';
import { BellIcon } from '../../ui/icons';

// Placeholder. Replace ComingSoon with this feature's real screens when it's built.
export const remindersFeature: FeatureManifest = {
  id: 'reminders',
  title: 'Reminders',
  nav: { label: 'Reminders', icon: BellIcon, path: '/reminders', order: 60 },
  routes: [
    {
      path: '/reminders',
      element: (
        <ComingSoon
          title="Reminders"
          icon={BellIcon}
          blurb="Gentle nudges for water, movement, CPAP, and check-ins."
        />
      ),
    },
  ],
};
