import { useEffect, useState } from 'react';
import { data } from './client';
import type {
  CollectionName,
  DailyLog,
  GoalPrefsRecord,
  QuotePrefsRecord,
  WaterDay,
  WaterSettingsRecord,
  UserSettings,
  MovementEntry,
  MovementPrefsRecord,
  SavedWorkout,
  RunSession,
  MindPrefsRecord,
  MindSession,
  JournalEntry,
  Reminder,
  ReminderLogEntry,
  ReminderPrefsRecord,
  MealEntry,
  FoodPrefsRecord,
  WorkoutRecord,
} from './types';

/** How to load each collection. Add an entry here for new collections. */
const loaders = {
  settings: () => data.getSettings(),
  dailyLogs: () => data.listDailyLogs(),
  // null (not undefined) means "loaded, and they haven't picked yet".
  quotePrefs: async () => (await data.getQuotePrefs()) ?? null,
  goalPrefs: async () => (await data.getGoalPrefs()) ?? null,
  waterDays: () => data.listWaterDays(),
  waterSettings: async () => (await data.getWaterSettings()) ?? null,
  movementEntries: () => data.listMovementEntries(),
  movementPrefs: async () => (await data.getMovementPrefs()) ?? null,
  savedWorkouts: () => data.listSavedWorkouts(),
  runSessions: () => data.listRunSessions(),
  mindPrefs: async () => (await data.getMindPrefs()) ?? null,
  mindSessions: () => data.listMindSessions(),
  journalEntries: () => data.listJournalEntries(),
  mealEntries: () => data.listMealEntries(),
  foodPrefs: async () => (await data.getFoodPrefs()) ?? null,
  reminders: () => data.listReminders(),
  reminderLog: () => data.listReminderLog(),
  reminderPrefs: async () => (await data.getReminderPrefs()) ?? null,
  workouts: () => data.listWorkouts('0000-01-01'),
} satisfies Partial<Record<CollectionName, () => Promise<unknown>>>;

type LiveCollection = keyof typeof loaders;

type Loaded<C extends LiveCollection> = Awaited<ReturnType<(typeof loaders)[C]>>;

/** Load a collection from the data layer and reload it whenever it changes. */
function useLive<C extends LiveCollection>(collection: C): Loaded<C> | undefined {
  const [value, setValue] = useState<Loaded<C>>();

  useEffect(() => {
    let active = true;
    const run = () => {
      (loaders[collection]() as Promise<Loaded<C>>).then((v) => {
        if (active) setValue(v);
      });
    };
    run();
    const unsubscribe = data.subscribe((c) => {
      if (c === collection) run();
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [collection]);

  return value;
}

/** Current settings. undefined while loading. */
export function useSettings(): UserSettings | undefined {
  return useLive('settings');
}

/** All daily logs, newest first. undefined while loading. */
export function useDailyLogs(): DailyLog[] | undefined {
  return useLive('dailyLogs');
}

/** Daily Quote interests. undefined while loading, null if not picked yet. */
export function useQuotePrefs(): QuotePrefsRecord | null | undefined {
  return useLive('quotePrefs');
}

/** Your goals picks. undefined while loading, null if not picked yet. */
export function useGoalPrefs(): GoalPrefsRecord | null | undefined {
  return useLive('goalPrefs');
}

/** All water days, newest first. undefined while loading. */
export function useWaterDays(): WaterDay[] | undefined {
  return useLive('waterDays');
}

/** Water settings. undefined while loading, null if never set. */
export function useWaterSettings(): WaterSettingsRecord | null | undefined {
  return useLive('waterSettings');
}

/** All movement entries, newest first. undefined while loading. */
export function useMovementEntries(): MovementEntry[] | undefined {
  return useLive('movementEntries');
}

/** Movement settings. undefined while loading, null if never saved. */
export function useMovementPrefs(): MovementPrefsRecord | null | undefined {
  return useLive('movementPrefs');
}

/** All meals, newest first. undefined while loading. */
export function useMealEntries(): MealEntry[] | undefined {
  return useLive('mealEntries');
}

/** Food settings (saved meals). undefined while loading, null if never saved. */
export function useFoodPrefs(): FoodPrefsRecord | null | undefined {
  return useLive('foodPrefs');
}

/** Saved workouts (Move tab), newest changed first. undefined while loading. */
export function useSavedWorkouts(): SavedWorkout[] | undefined {
  return useLive('savedWorkouts');
}

/** Runner sessions, newest first. undefined while loading. */
export function useRunSessions(): RunSession[] | undefined {
  return useLive('runSessions');
}

/** Mind settings. undefined while loading, null if never saved. */
export function useMindPrefs(): MindPrefsRecord | null | undefined {
  return useLive('mindPrefs');
}

/** Mind skill sessions, newest first. undefined while loading. */
export function useMindSessions(): MindSession[] | undefined {
  return useLive('mindSessions');
}

/** Journal entries, newest first. undefined while loading. */
export function useJournalEntries(): JournalEntry[] | undefined {
  return useLive('journalEntries');
}

/** All reminders, oldest first. undefined while loading. */
export function useReminders(): Reminder[] | undefined {
  return useLive('reminders');
}

/** What happened to each go of each reminder. undefined while loading. */
export function useReminderLog(): ReminderLogEntry[] | undefined {
  return useLive('reminderLog');
}

/** "Bug me" settings. undefined while loading, null if never saved. */
export function useReminderPrefs(): ReminderPrefsRecord | null | undefined {
  return useLive('reminderPrefs');
}

/** All worked-zone records (what the body map counts as worked), oldest first. undefined while loading. */
export function useWorkouts(): WorkoutRecord[] | undefined {
  return useLive('workouts');
}
