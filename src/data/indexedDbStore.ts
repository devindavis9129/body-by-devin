import Dexie, { type Table } from 'dexie';
import type { DataStore } from './store';
import type {
  BackupFile,
  CachedRecord,
  CollectionName,
  DailyLog,
  DailyLogFields,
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
  settingsId,
} from './defaults';
import { isValidISODate } from '../lib/dates';

/** The on-device database. Nothing outside this file touches Dexie. */
class BodyByDevinDB extends Dexie {
  dailyLogs!: Table<DailyLog, string>;
  settings!: Table<UserSettings, string>;
  cache!: Table<CachedRecord, string>;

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
    return found ?? defaultSettings(this.userId);
  }

  async updateSettings(
    patch: Partial<Pick<UserSettings, 'onboardedAt' | 'waterGoalCups' | 'theme'>>,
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

  // ---------- Backup ----------

  async exportAll(): Promise<BackupFile> {
    const [dailyLogs, settings] = await Promise.all([
      this.listDailyLogs(),
      this.db.settings.where('userId').equals(this.userId).toArray(),
    ]);
    return {
      app: 'body-by-devin',
      backupVersion: 1,
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      data: { dailyLogs, settings },
    };
  }

  async importAll(file: unknown): Promise<{ dailyLogs: number }> {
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

    await this.db.transaction('rw', this.db.dailyLogs, this.db.settings, async () => {
      await this.db.dailyLogs.where('userId').equals(this.userId).delete();
      await this.db.dailyLogs.bulkPut([...byDate.values()]);
      if (settings) {
        await this.db.settings.put(settings);
      }
    });
    this.emit('dailyLogs');
    this.emit('settings');
    return { dailyLogs: byDate.size };
  }

  /** For tests only. */
  async destroy(): Promise<void> {
    await this.db.delete();
  }
}

interface RawBackup {
  data: { dailyLogs: Record<string, unknown>[]; settings: Record<string, unknown>[] };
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
  const { dailyLogs, settings } = file.data;
  if (!Array.isArray(dailyLogs)) {
    throw new Error('That backup is missing its daily logs.');
  }
  return {
    data: {
      dailyLogs: dailyLogs.filter(isObject),
      settings: Array.isArray(settings) ? settings.filter(isObject) : [],
    },
  };
}
