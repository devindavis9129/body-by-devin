import type {
  BackupFile,
  BodyCheckIn,
  WorkoutRecord,
  CachedRecord,
  CollectionName,
  DailyLog,
  DailyLogFields,
  ISODate,
  UserSettings,
} from './types';

/**
 * The contract every storage backend must follow.
 *
 * The app ONLY talks to storage through this interface (via `data` in
 * ./index.ts). Today it is backed by IndexedDB on the device. To move to a
 * cloud database with logins later, write another class that implements
 * DataStore and swap it in ./index.ts. No screens need to change.
 */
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
    patch: Partial<Pick<UserSettings, 'onboardedAt' | 'waterGoalCups' | 'theme'>>,
  ): Promise<UserSettings>;

  // Body Map
  /** Body check-ins for one local day. */
  getBodyCheckIns(date: ISODate): Promise<BodyCheckIn[]>;
  /** Save (or replace) one zone's check-in for its day. Bookkeeping fields are filled in. */
  saveBodyCheckIn(
    entry: Pick<BodyCheckIn, 'date' | 'zone' | 'fine' | 'feel' | 'followUps' | 'savedAt'>,
  ): Promise<BodyCheckIn>;
  /** Workouts on or after a date, oldest first. */
  listWorkouts(sinceDate: ISODate): Promise<WorkoutRecord[]>;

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
  importAll(file: unknown): Promise<{ dailyLogs: number; bodyCheckIns: number; workouts: number }>;

  /** Get told when data changes. Returns an unsubscribe function. */
  subscribe(listener: (collection: CollectionName) => void): () => void;
}
