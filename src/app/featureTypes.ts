import type { ComponentType, ReactNode } from 'react';
import type { IconProps } from '../ui/icons';

/**
 * Every feature folder exports one FeatureManifest from its index.tsx.
 * The app shell reads the list in ./features.ts to build the bottom nav
 * and the screens. Adding a feature = new folder + one line in that list.
 */
export interface FeatureManifest {
  /** Short unique id, e.g. "today". Same as the folder name. */
  id: string;
  /** Shown as the page title and in places like Settings. */
  title: string;
  /** Include this to show the feature as a bottom nav tab. */
  nav?: {
    label: string;
    icon: ComponentType<IconProps>;
    /** Where the tab goes. Must match one of the routes below. */
    path: string;
    /** Lower numbers sit further left. */
    order: number;
    /** Other path prefixes that should also highlight this tab. */
    alsoActiveOn?: string[];
  };
  /** Screens this feature provides. Paths start with "/". */
  routes: { path: string; element: ReactNode }[];
}
