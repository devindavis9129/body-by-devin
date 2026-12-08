import type {
  BackupFile,
  BodyCheckIn,
  WorkoutRecord,
  CachedRecord,
  CollectionName,
  DailyLog,
  DailyLogFields,
  SettingsPatch,
  GoalPrefsRecord,
  WaterDay,
  WaterEntry,
  WaterSettingsRecord,
  ISODate,
  SpotCheckIn,
  MovementEntry,
  MovementPrefsRecord,
  SavedWorkout,
  RunSession,
  MindPrefsRecord,
  MindSession,
  MindHelped,
  JournalEntry,
  Reminder,
  ReminderLogEntry,
  ReminderPrefsRecord,
  ReminderStatus,
  MealEntry,
  MealFeel,
  FoodPrefsRecord,
  QuoteDayRecord,
  QuotePrefsRecord,
  UserSettings,
} from './types';

/** How many records a restore brought back. */
export interface ImportCounts {
  dailyLogs: number;
  bodyCheckIns: number;
  workouts: number;
  quoteDays: number;
  quoteFavorites: number;
  goals: number;
  waterDays: number;
  spotCheckIns: number;
  movementEntries: number;
  mealEntries: number;
  savedWorkouts: number;
  runSessions: number;
  mindSessions: number;
  journalEntries: number;
  reminders: number;
}

/**
 * The contract every storage backend must follow.
 *
 * The app ONLY talks to storage through this interface (via `data` in
 * ./index.ts). Today it is backed by IndexedDB on the device. To move to a
 * cloud database with logins later, write another class that implements
 * DataStore and swap it in ./index.ts. No screens need to change.
 */
/** What it takes to save a reminder. Pass `id` to replace one (or to create one with a fixed id). */
export type ReminderInput = Pick<Reminder, 'kind' | 'title' | 'body' | 'link' | 'schedule' | 'enabled' | 'bugMe' | 'source'> & { id?: string };

/** What it takes to log a meal. */
export type NewMealEntry = Pick<MealEntry, 'date' | 'slot' | 'name' | 'tags' | 'portion' | 'proteinGrams' | 'feel'>;

export interface DataStore {
  /** The id of whoever is using the app right now. */
  getUserId(): string;

  // Daily logs
  getDailyLog(date: ISODate): Promise<DailyLog | undefined>;
  /** Create or update the log for a date. Only the given fields change. */
  saveDailyLog(date: ISODate, fields: Partial<DailyLogFields>): Promise<DailyLog>;
  /** All of this user's logs, newest date first. */
  listDailyLogs(): Promise<DailyLog[]>;

  // Settings
  getSettings(): Promise<UserSettings>;
  updateSettings(
    patch: SettingsPatch,
  ): Promise<UserSettings>;

  // Body Map
  /** Body check-ins for one local day. */
  getBodyCheckIns(date: ISODate): Promise<BodyCheckIn[]>;
  /** Save (or replace) one zone's check-in for its day. Bookkeeping fields are filled in. */
  saveBodyCheckIn(
    entry: Pick<BodyCheckIn, 'date' | 'zone' | 'fine' | 'feel' | 'followUps' | 'savedAt' | 'parts'>,
  ): Promise<BodyCheckIn>;
  /** Check-ins for spots that aren't body map areas (knees, feet...), for one day. */
  getSpotCheckIns(date: ISODate): Promise<SpotCheckIn[]>;
  /** Save (or replace) one spot's check-in for its day. */
  saveSpotCheckIn(
    entry: Pick<SpotCheckIn, 'date' | 'spot' | 'fine' | 'feel' | 'followUps' | 'savedAt' | 'parts'>,
  ): Promise<SpotCheckIn>;
  /** Workouts on or after a date, oldest first. */
  listWorkouts(sinceDate: ISODate): Promise<WorkoutRecord[]>;
  /**
   * Save a workout. With `key`, there is one workout per day per key
   * (id `<userId>:<date>:<key>`), replaced on each save. Without it, a new one is added.
   */
  saveWorkout(entry: Pick<WorkoutRecord, 'date' | 'zones' | 'intensity' | 'source'> & { key?: string }): Promise<WorkoutRecord>;
  /** Remove the keyed workout for a day (see saveWorkout). Nothing happens if there isn't one. */
  deleteWorkout(date: ISODate, key: string): Promise<void>;

  // Daily Quote
  /** This person's quote interests, or undefined if they haven't picked yet. */
  getQuotePrefs(): Promise<QuotePrefsRecord | undefined>;
  saveQuotePrefs(prefs: { interests: string[]; faiths: string[] }): Promise<QuotePrefsRecord>;
  getQuoteDay(date: ISODate): Promise<QuoteDayRecord | undefined>;
  /** Save (or replace) the quote for a day. */
  saveQuoteDay(entry: { date: ISODate; quoteId: string; skips: number }): Promise<QuoteDayRecord>;
  /** quoteIds from the most recent days, newest first. */
  recentQuoteIds(limit: number): Promise<string[]>;
  /** Favorite quoteIds, newest first. */
  listQuoteFavorites(): Promise<string[]>;
  setQuoteFavorite(quoteId: string, on: boolean): Promise<void>;

  // Your goals
  /** Goal picks, or undefined if they haven't picked yet. */
  getGoalPrefs(): Promise<GoalPrefsRecord | undefined>;
  saveGoalPrefs(goals: string[]): Promise<GoalPrefsRecord>;

  // Water
  /** Water settings, or undefined if never set. */
  getWaterSettings(): Promise<WaterSettingsRecord | undefined>;
  saveWaterSettings(s: Pick<WaterSettingsRecord, 'unit' | 'cupSize' | 'goalCups'>): Promise<WaterSettingsRecord>;
  getWaterDay(date: ISODate): Promise<WaterDay | undefined>;
  /** All of this user's water days, newest date first. */
  listWaterDays(): Promise<WaterDay[]>;
  /** Save (or replace) the cups logged on a day. */
  saveWaterDay(date: ISODate, entries: WaterEntry[]): Promise<WaterDay>;

  // Movement
  /** All of this user's movement entries, newest date first, then newest logged first. */
  listMovementEntries(): Promise<MovementEntry[]>;
  /** Log one movement. Bookkeeping fields are filled in. */
  addMovementEntry(
    entry: Pick<MovementEntry, 'date' | 'type' | 'activity' | 'minutes' | 'bodyParts' | 'source' | 'moveId' | 'lifts'>,
  ): Promise<MovementEntry>;
  deleteMovementEntry(id: string): Promise<void>;
  /** Movement settings, or undefined if never saved. */
  getMovementPrefs(): Promise<MovementPrefsRecord | undefined>;
  /** Change some movement settings; the rest stay as they are. */
  saveMovementPrefs(
    p: Partial<Pick<MovementPrefsRecord, 'customCardio' | 'routineSwaps' | 'dayLevel' | 'equipment' | 'runner' | 'wgerPicks'>>,
  ): Promise<MovementPrefsRecord>;
  /** Saved workouts (Move tab), newest changed first. */
  listSavedWorkouts(): Promise<SavedWorkout[]>;
  /** Create (no id) or update (id) a saved workout. */
  saveWorkoutPlan(w: Pick<SavedWorkout, 'name' | 'level' | 'minutes' | 'steps'> & { id?: string }): Promise<SavedWorkout>;
  deleteSavedWorkout(id: string): Promise<void>;
  /** Runner sessions, newest first. */
  listRunSessions(): Promise<RunSession[]>;
  addRunSession(r: Omit<RunSession, 'id' | 'userId' | 'createdAt' | 'updatedAt'>): Promise<RunSession>;
  deleteRunSession(id: string): Promise<void>;

  // Mind
  /** Mind settings, or undefined if never saved. */
  getMindPrefs(): Promise<MindPrefsRecord | undefined>;
  /** Change some Mind settings; the rest are kept. */
  saveMindPrefs(
    p: Partial<Pick<MindPrefsRecord, 'starterSeen' | 'starterAnswers' | 'starterKit' | 'vibrate' | 'skillSettings' | 'lifeMap'>>,
  ): Promise<MindPrefsRecord>;
  /** Mind skill sessions, newest first. */
  listMindSessions(): Promise<MindSession[]>;
  addMindSession(
    s: Pick<MindSession, 'date' | 'skillId' | 'minutes' | 'completed' | 'helped'> & Partial<Pick<MindSession, 'feelings' | 'note' | 'details'>>,
  ): Promise<MindSession>;
  /** Set (or clear, with null) the "Did that help?" answer. */
  setMindSessionHelped(id: string, helped: MindHelped | null): Promise<void>;
  /** Replace a session's private note (e.g. urge surfing's "What set it off?" typed after the fact). */
  setMindSessionNote(id: string, note: string): Promise<void>;

  // Journal (Mind tab)
  /** Journal entries, newest first. */
  listJournalEntries(): Promise<JournalEntry[]>;
  /** Add a journal entry, or replace one when `id` is given. */
  saveJournalEntry(e: Pick<JournalEntry, 'date' | 'kind' | 'prompt' | 'text' | 'mood'> & { id?: string }): Promise<JournalEntry>;
  /** Delete one entry for good. */
  deleteJournalEntry(id: string): Promise<void>;

  // Food
  /** All of this user's meals, newest date first, then newest logged first. */
  listMealEntries(): Promise<MealEntry[]>;
  /** Log one meal. Bookkeeping fields are filled in. */
  addMealEntry(entry: NewMealEntry): Promise<MealEntry>;
  /** Set (or clear, with null) how a meal felt afterward. */
  setMealFeel(id: string, feel: MealFeel[] | null): Promise<void>;
  deleteMealEntry(id: string): Promise<void>;
  /** Food settings, or undefined if never saved. */
  getFoodPrefs(): Promise<FoodPrefsRecord | undefined>;
  /** Change some food settings; the rest are kept. */
  saveFoodPrefs(p: Partial<Pick<FoodPrefsRecord, 'savedMeals' | 'open' | 'avoid'>>): Promise<FoodPrefsRecord>;

  // Reminders
  listReminders(): Promise<Reminder[]>;
  saveReminder(r: ReminderInput): Promise<Reminder>;
  deleteReminder(id: string): Promise<void>;
  /** What happened to each go of each reminder. */
  listReminderLog(): Promise<ReminderLogEntry[]>;
  /** Mark one go done, skipped, or snoozed until a time. */
  setReminderStatus(reminderId: string, occurrence: string, status: ReminderStatus, snoozeUntil?: string | null): Promise<void>;
  getReminderPrefs(): Promise<ReminderPrefsRecord | undefined>;
  saveReminderPrefs(p: Partial<Pick<ReminderPrefsRecord, 'nagEveryMin' | 'nagMaxTimes'>>): Promise<ReminderPrefsRecord>;

  // Cache for outside sources (used by src/services, never by screens)
  getCached<T>(key: string): Promise<CachedRecord<T> | undefined>;
  putCached<T>(entry: {
    key: string;
    sourceId: string;
    payload: T;
    /** How long until it should be refreshed. */
    ttlMs: number;
  }): Promise<CachedRecord<T>>;
  /** Delete cached data, for one source or all of them. */
  clearCache(sourceId?: string): Promise<void>;

  // Backup
  exportAll(): Promise<BackupFile>;
  /** Replaces ALL of this user's data with the backup's contents. */
  importAll(file: unknown): Promise<ImportCounts>;

  /** Get told when data changes. Returns an unsubscribe function. */
  subscribe(listener: (collection: CollectionName) => void): () => void;
}
