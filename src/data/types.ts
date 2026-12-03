/**
 * Data model for Body By Devin.
 *
 * Every stored record extends BaseRecord, so every record carries a userId.
 * Right now there is only one user ("local-user"), but when logins arrive
 * the same shapes work unchanged.
 */

/** A calendar date in the user's local time, formatted "YYYY-MM-DD". */
export type ISODate = string;

/** Fields every stored record has. */
export interface BaseRecord {
  /** Unique id for this record. */
  id: string;
  /** Who this record belongs to. */
  userId: string;
  /** ISO timestamp, set once when the record is first saved. */
  createdAt: string;
  /** ISO timestamp, updated on every save. */
  updatedAt: string;
}

/** A 1 to 5 rating. null means "not set yet". */
export type Rating = 1 | 2 | 3 | 4 | 5;

/** One day's log. There is at most one per user per date. */
export interface DailyLog extends BaseRecord {
  date: ISODate;
  /** Total hours slept. */
  sleepHours: number | null;
  /** Hours of that sleep with the CPAP on. */
  cpapHours: number | null;
  /** Free text: what I ate today. */
  meals: string;
  /** Cups of water (1 cup = 8 oz). */
  waterCups: number;
  movementMinutes: number | null;
  /** Free text: what kind of movement. */
  movementWhat: string;
  wins: string;
  notes: string;
  /** Today's focus / intention. */
  focus: string;
  /** Lower is better. */
  bloat: Rating | null;
  /** Lower is better. */
  stiffness: Rating | null;
  /** Higher is better. */
  mood: Rating | null;
}

/** The editable parts of a DailyLog (everything but bookkeeping fields). */
export type DailyLogFields = Omit<DailyLog, keyof BaseRecord | 'date'>;

export type ThemePreference = 'system' | 'light' | 'dark';

/** App settings. One record per user. */
export interface UserSettings extends BaseRecord {
  /** When the user accepted the first-launch screen. null = not yet. */
  onboardedAt: string | null;
  /** Daily water goal in cups. */
  waterGoalCups: number;
  theme: ThemePreference;
}

/** The shape of an exported backup file. */
export interface BackupFile {
  app: 'body-by-devin';
  /** Version of this backup file format. */
  backupVersion: 1;
  /** Version of the data model the records follow. */
  schemaVersion: number;
  exportedAt: string;
  data: {
    dailyLogs: DailyLog[];
    settings: UserSettings[];
  };
}

/** Names of the record collections, used for change notifications. */
export type CollectionName = 'dailyLogs' | 'settings';
