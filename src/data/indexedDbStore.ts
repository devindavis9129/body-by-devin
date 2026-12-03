import Dexie, { type Table } from 'dexie';
import type { DataStore } from './store';
import type {
  BackupFile,
  BodyCheckIn,
  WorkoutRecord,
  CachedRecord,
  CollectionName,
  DailyLog,
  DailyLogFields,
  SettingsPatch,
  ISODate,
  UserSettings,
} from './types';
import {
  SCHEMA_VERSION,
  defaultSettings,
  emptyDailyLogFields,
  newId,
  normalizeDailyLog,
  normalizeSettings,
  bodyCheckInId,
  normalizeBodyCheckIn,
  normalizeWorkout,
  settingsId,
} from './defaults';
import { isValidISODate } from '../lib/dates';

/** The on-device database. Nothing outside this file touches Dexie. */
class BodyByDevinDB extends Dexie {
  dailyLogs!: Table<DailyLog, string>;
  settings!: Table<UserSettings, string>;
  cache!: Table<CachedRecord, string>;
  bodyCheckIns!: Table<BodyCheckIn, string>;
  workouts!: Table<WorkoutRecord, string>;

  constructor(name: string) {
    super(name);
    // Version 1. To change the schema later, add this.version(2).stores(...)
    // with an .upgrade() step. Never edit version 1 in place.
    this.version(1).stores({
      dailyLogs: 'id, userId, &[userId+date], updatedAt',
      settings: 'id, userId',
    });
    // Version 2: cache for outside sources (USDA, Open Food Facts, wger).
    this.version(2).stores({
      cache: 'id, userId, &[userId+key], sourceId, expiresAt',
    });
    // Version 3: Body Map check-ins, and workouts (written by a future feature).
    this.version(3).stores({
      bodyCheckIns: 'id, userId, [userId+date]',
      workouts: 'id, userId, [userId+date]',
    });
  }
}

export class IndexedDbStore implements DataStore {
  private db: BodyByDevinDB;
  private userId: string;
  private listeners = new Set<(c: CollectionName) => void>();

  constructor(userId: string, dbName = 'body-by-devin') {
    this.userId = userId;
    this.db = new BodyByDevinDB(dbName);
  }

  getUserId(): string {
    return this.userId;
  }

  private emit(collection: CollectionName) {
    this.listeners.forEach((l) => l(collection));
  }

  subscribe(listener: (collection: CollectionName) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  // ---------- Daily logs ----------

  async getDailyLog(date: ISODate): Promise<DailyLog | undefined> {
    return this.db.dailyLogs.where('[userId+date]').equals([this.userId, date]).first();
  }

  async saveDailyLog(date: ISODate, fields: Partial<DailyLogFields>): Promise<DailyLog> {
    if (!isValidISODate(date)) throw new Error(`Invalid date: ${date}`);
    const saved = await this.db.transaction('rw', this.db.dailyLogs, async () => {
      const now = new Date().toISOString();
      const existing = await this.getDailyLog(date);
      const record: DailyLog = existing
        ? { ...existing, ...fields, updatedAt: now }
        : {
            ...emptyDailyLogFields(),
            ...fields,
            id: newId(),
            userId: this.userId,
            date,
            createdAt: now,
            updatedAt: now,
          };
      await this.db.dailyLogs.put(record);
      return record;
    });
    this.emit('dailyLogs');
    return saved;
  }

  async listDailyLogs(): Promise<DailyLog[]> {
    const logs = await this.db.dailyLogs.where('userId').equals(this.userId).toArray();
    return logs.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  }

  // ---------- Settings ----------

  async getSettings(): Promise<UserSettings> {
    const found = await this.db.settings.get(settingsId(this.userId));
    // Spread over defaults so settings saved by older versions get any new fields.
    return found ? { ...defaultSettings(this.userId), ...found } : defaultSettings(this.userId);
  }

  async updateSettings(
    patch: SettingsPatch,
  ): Promise<UserSettings> {
    const saved = await this.db.transaction('rw', this.db.settings, async () => {
      const current = await this.getSettings();
      const next: UserSettings = { ...current, ...patch, updatedAt: new Date().toISOString() };
      await this.db.settings.put(next);
      return next;
    });
    this.emit('settings');
    return saved;
  }

  // ---------- Cache ----------

  private cacheId(key: string) {
    return `cache:${this.userId}:${key}`;
  }

  async getCached<T>(key: string): Promise<CachedRecord<T> | undefined> {
    return (await this.db.cache.get(this.cacheId(key))) as CachedRecord<T> | undefined;
  }

  async putCached<T>(entry: {
    key: string;
    sourceId: string;
    payload: T;
    ttlMs: number;
  }): Promise<CachedRecord<T>> {
    const now = new Date();
    const id = this.cacheId(entry.key);
    const existing = await this.db.cache.get(id);
    const record: CachedRecord<T> = {
      id,
      userId: this.userId,
      createdAt: existing?.createdAt ?? now.toISOString(),
      updatedAt: now.toISOString(),
      key: entry.key,
      sourceId: entry.sourceId,
      fetchedAt: now.toISOString(),
      expiresAt: now.getTime() + entry.ttlMs,
      payload: entry.payload,
    };
    await this.db.cache.put(record);
    return record;
  }

  async clearCache(sourceId?: string): Promise<void> {
    const mine = this.db.cache.where('userId').equals(this.userId);
    await (sourceId ? mine.filter((r) => r.sourceId === sourceId) : mine).delete();
  }

  // ---------- Body Map ----------

  async getBodyCheckIns(date: ISODate): Promise<BodyCheckIn[]> {
    return this.db.bodyCheckIns.where('[userId+date]').equals([this.userId, date]).toArray();
  }

  async saveBodyCheckIn(
    entry: Pick<BodyCheckIn, 'date' | 'zone' | 'fine' | 'feel' | 'followUps' | 'savedAt'>,
  ): Promise<BodyCheckIn> {
    if (!isValidISODate(entry.date)) throw new Error(`Invalid date: ${entry.date}`);
    const id = bodyCheckInId(this.userId, entry.date, entry.zone);
    const saved = await this.db.transaction('rw', this.db.bodyCheckIns, async () => {
      const now = new Date().toISOString();
      const existing = await this.db.bodyCheckIns.get(id);
      const record: BodyCheckIn = {
        id,
        userId: this.userId,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        date: entry.date,
        zone: entry.zone,
        fine: entry.fine,
        feel: { ...entry.feel },
        followUps: { ...entry.followUps },
        savedAt: entry.savedAt,
      };
      await this.db.bodyCheckIns.put(record);
      return record;
    });
    this.emit('bodyCheckIns');
    return saved;
  }

  async listWorkouts(sinceDate: ISODate): Promise<WorkoutRecord[]> {
    const rows = await this.db.workouts
      .where('[userId+date]')
      .between([this.userId, sinceDate], [this.userId, Dexie.maxKey], true, true)
      .toArray();
    return rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  }

  // ---------- Backup ----------

  async exportAll(): Promise<BackupFile> {
    const mine = <T,>(t: Table<T, string>) => t.where('userId').equals(this.userId).toArray();
    const [dailyLogs, settings, bodyCheckIns, workouts] = await Promise.all([
      this.listDailyLogs(),
      mine(this.db.settings),
      mine(this.db.bodyCheckIns),
      mine(this.db.workouts),
    ]);
    return {
      app: 'body-by-devin',
      backupVersion: 1,
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      data: { dailyLogs, settings, bodyCheckIns, workouts },
    };
  }

  async importAll(
    file: unknown,
  ): Promise<{ dailyLogs: number; bodyCheckIns: number; workouts: number }> {
    const parsed = parseBackup(file);
    // Records are re-assigned to the current user, so a backup made before
    // logins existed can be restored into a real account later.
    const logs = parsed.data.dailyLogs
      .map((r) => normalizeDailyLog(r, this.userId))
      .filter((l) => isValidISODate(l.date));
    // Keep one log per date (last one wins) so the unique index is respected.
    const byDate = new Map(logs.map((l) => [l.date, l]));
    const settingsRaw = parsed.data.settings[0];
    const settings = settingsRaw ? normalizeSettings(settingsRaw, this.userId) : undefined;
    // Older backups (schema 1) have no body check-ins or workouts; they restore as empty.
    const checkIns = new Map(
      parsed.data.bodyCheckIns
        .map((r) => normalizeBodyCheckIn(r, this.userId))
        .filter((c): c is BodyCheckIn => c !== null)
        .map((c) => [c.id, c]),
    );
    const workouts = parsed.data.workouts
      .map((r) => normalizeWorkout(r, this.userId))
      .filter((w): w is WorkoutRecord => w !== null);

    const tables = [this.db.dailyLogs, this.db.settings, this.db.bodyCheckIns, this.db.workouts];
    await this.db.transaction('rw', tables, async () => {
      await this.db.dailyLogs.where('userId').equals(this.userId).delete();
      await this.db.dailyLogs.bulkPut([...byDate.values()]);
      if (settings) {
        await this.db.settings.put(settings);
      }
      await this.db.bodyCheckIns.where('userId').equals(this.userId).delete();
      await this.db.bodyCheckIns.bulkPut([...checkIns.values()]);
      await this.db.workouts.where('userId').equals(this.userId).delete();
      await this.db.workouts.bulkPut(workouts);
    });
    (['dailyLogs', 'settings', 'bodyCheckIns', 'workouts'] as const).forEach((c) => this.emit(c));
    return { dailyLogs: byDate.size, bodyCheckIns: checkIns.size, workouts: workouts.length };
  }

  /** For tests only. */
  async destroy(): Promise<void> {
    await this.db.delete();
  }
}

type Rows = Record<string, unknown>[];
interface RawBackup {
  data: { dailyLogs: Rows; settings: Rows; bodyCheckIns: Rows; workouts: Rows };
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Check that something looks like one of our backup files. */
function parseBackup(file: unknown): RawBackup {
  if (!isObject(file) || file.app !== 'body-by-devin' || !isObject(file.data)) {
    throw new Error("That file doesn't look like a Body By Devin backup.");
  }
  if (typeof file.schemaVersion === 'number' && file.schemaVersion > SCHEMA_VERSION) {
    throw new Error('That backup came from a newer version of the app. Update the app first.');
  }
  const { dailyLogs, settings, bodyCheckIns, workouts } = file.data;
  if (!Array.isArray(dailyLogs)) {
    throw new Error('That backup is missing its daily logs.');
  }
  return {
    data: {
      dailyLogs: dailyLogs.filter(isObject),
      settings: Array.isArray(settings) ? settings.filter(isObject) : [],
      bodyCheckIns: Array.isArray(bodyCheckIns) ? bodyCheckIns.filter(isObject) : [],
      workouts: Array.isArray(workouts) ? workouts.filter(isObject) : [],
    },
  };
}
