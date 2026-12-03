/**
 * THE data layer. Every screen gets and saves data through `data` (or the
 * hooks below). Nothing else in the app touches storage directly.
 * See ./client.ts for how to swap in a cloud database later.
 */
export { data } from './client';
export type { DataStore, ImportCounts } from './store';
export * from './types';
export { emptyDailyLogFields, DEFAULT_WATER_GOAL_CUPS, SCHEMA_VERSION } from './defaults';
export { useSettings, useDailyLogs, useQuotePrefs, useGoalPrefs, useWaterDays, useWaterSettings } from './hooks';
