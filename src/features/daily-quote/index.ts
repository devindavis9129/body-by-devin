// Public entry point for the Daily Quote feature.
export { dailyQuoteFeature } from './manifest';
export { QuoteCard, type QuoteStore } from './QuoteCard';
export { InterestPicker } from './InterestPicker';
export { QuoteSetup, QuoteInterestsScreen } from './QuoteSetup';
export { quoteStore, useDailyQuotePrefs, saveQuoteInterests, toQuotePrefs } from './data';
