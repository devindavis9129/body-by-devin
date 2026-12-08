/**
 * THE list of features. The shell builds the bottom nav and all screens
 * from this list. To add a feature, create its folder under src/features
 * and add its manifest here.
 */
import type { FeatureManifest } from './featureTypes';
import { todayFeature } from '../features/today';
import { historyFeature } from '../features/history';
import { settingsFeature } from '../features/settings';
import { sourcesFeature } from '../features/sources';
import { dailyQuoteFeature } from '../features/daily-quote';
import { goalsFeature } from '../features/goals';
import { waterFeature } from '../features/water';
import { trendsFeature } from '../features/trends';
import { moveFeature } from '../features/move';
import { foodFeature } from '../features/food';
import { mindFeature } from '../features/mind';
import { remindersFeature } from '../features/reminders';
import { lockFeature } from '../features/lock';
import { chronicFeature } from '../features/chronic';

export const features: FeatureManifest[] = [
  todayFeature,
  historyFeature,
  settingsFeature,
  sourcesFeature,
  dailyQuoteFeature,
  goalsFeature,
  waterFeature,
  trendsFeature,
  moveFeature,
  foodFeature,
  mindFeature,
  remindersFeature,
  lockFeature,
  chronicFeature,
];

export const navItems = features
  .flatMap((f) => (f.nav ? [f.nav] : []))
  .sort((a, b) => a.order - b.order);
