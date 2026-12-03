import type { FeatureManifest } from '../../app/featureTypes';
import { QuoteInterestsScreen } from './QuoteSetup';

/** Settings > Quote interests. No nav tab; the card itself lives on Today. */
export const dailyQuoteFeature: FeatureManifest = {
  id: 'daily-quote',
  title: 'Daily Quote',
  routes: [{ path: '/settings/quote-interests', element: <QuoteInterestsScreen /> }],
};
