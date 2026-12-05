/**
 * THE data layer. Every screen gets and saves data through `data` (or the
 * hooks below). Nothing else in the app touches storage directly.
 * See ./client.ts for how to swap in a cloud database later.
 */
export { data } from './client';
export type { DataStore, ImportCounts, NewMealEntry, ReminderInput } from './store';
export * from './types';
export { emptyDailyLogFields, DEFAULT_WATER_GOAL_CUPS, SCHEMA_VERSION, BODY_PART_ID_LIST, FEEL_ITEM_IDS, GUT_TAG_IDS, DEFAULT_NAG_EVERY_MIN, DEFAULT_NAG_MAX_TIMES } from './defaults';
export { useSettings, useDailyLogs, useQuotePrefs, useGoalPrefs, useWaterDays, useWaterSettings, useMovementEntries, useMovementPrefs, useSavedWorkouts, useRunSessions, useMindPrefs, useMindSessions, useJournalEntries, useMealEntries, useFoodPrefs, useReminders, useReminderLog, useReminderPrefs, useWorkouts } from './hooks';
