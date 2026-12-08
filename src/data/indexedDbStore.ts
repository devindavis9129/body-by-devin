import Dexie, { type Table } from 'dexie';
import type { DataStore, ImportCounts, NewMealEntry, ReminderInput } from './store';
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
  QuoteFavoriteRecord,
  QuotePrefsRecord,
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
  normalizeQuoteDay,
  normalizeQuoteFavorite,
  normalizeQuotePrefs,
  quoteDayId,
  quoteFavoriteId,
  quotePrefsId,
  goalPrefsId,
  normalizeGoalPrefs,
  normalizeWaterDay,
  normalizeWaterSettings,
  waterDayFromOldLog,
  waterDayId,
  waterSettingsFromOld,
  waterSettingsId,
  normalizeSpotCheckIn,
  spotCheckInId,
  movementPrefsId,
  normalizeMovementEntry,
  normalizeMovementPrefs,
  normalizeSavedWorkout,
  normalizeRunSession,
  normalizeMindPrefs,
  normalizeMindSession,
  normalizeJournalEntry,
  mindPrefsId,
  foodPrefsId,
  normalizeMealEntry,
  normalizeFoodPrefs,
  normalizeReminder,
  normalizeReminderLogEntry,
  normalizeReminderPrefs,
  reminderLogId,
  reminderPrefsId,
} from './defaults';
import { isValidISODate } from '../lib/dates';

/** The on-device database. Nothing outside this file touches Dexie. */
/**
 * Logs saved before a field existed (e.g. sleepFactors, added Dec 5, 2026) are missing it.
 * Fill every DailyLog field's empty value on read so features never see undefined.
 */
function withLogDefaults(log: DailyLog): DailyLog {
  return { ...emptyDailyLogFields(), ...log };
}

class BodyByDevinDB extends Dexie {
  dailyLogs!: Table<DailyLog, string>;
  settings!: Table<UserSettings, string>;
  cache!: Table<CachedRecord, string>;
  bodyCheckIns!: Table<BodyCheckIn, string>;
  workouts!: Table<WorkoutRecord, string>;
  quotePrefs!: Table<QuotePrefsRecord, string>;
  quoteDays!: Table<QuoteDayRecord, string>;
  quoteFavorites!: Table<QuoteFavoriteRecord, string>;
  goalPrefs!: Table<GoalPrefsRecord, string>;
  waterSettings!: Table<WaterSettingsRecord, string>;
  waterDays!: Table<WaterDay, string>;
  spotCheckIns!: Table<SpotCheckIn, string>;
  movementEntries!: Table<MovementEntry, string>;
  movementPrefs!: Table<MovementPrefsRecord, string>;
  savedWorkouts!: Table<SavedWorkout, string>;
  runSessions!: Table<RunSession, string>;
  mindPrefs!: Table<MindPrefsRecord, string>;
  mindSessions!: Table<MindSession, string>;
  journalEntries!: Table<JournalEntry, string>;
  mealEntries!: Table<MealEntry, string>;
  foodPrefs!: Table<FoodPrefsRecord, string>;
  reminders!: Table<Reminder, string>;
  reminderLog!: Table<ReminderLogEntry, string>;
  reminderPrefs!: Table<ReminderPrefsRecord, string>;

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
    // Version 4: Daily Quote (interests, the quote picked each day, favorites).
    this.version(4).stores({
      quotePrefs: 'id, userId',
      quoteDays: 'id, userId, [userId+date]',
      quoteFavorites: 'id, userId, [userId+updatedAt]',
    });
    // Version 5: Your goals (which goal-based features are on).
    this.version(5).stores({
      goalPrefs: 'id, userId',
    });
    // Version 6: Water tracker. Moves the old daily-log water counter
    // (whole 8 oz cups) and the old "Daily water goal" into the new tables,
    // so no past water days are lost. The old fields are left in place.
    this.version(6)
      .stores({
        waterSettings: 'id, userId',
        waterDays: 'id, userId, [userId+date]',
      })
      .upgrade(async (tx) => {
        const logs = (await tx.table('dailyLogs').toArray()) as DailyLog[];
        const days = logs.map(waterDayFromOldLog).filter((d): d is WaterDay => d !== null);
        await tx.table('waterDays').bulkPut(days);
        const settings = (await tx.table('settings').toArray()) as UserSettings[];
        const water = settings
          .map((s) => waterSettingsFromOld(s.userId, s.waterGoalCups))
          .filter((w): w is WaterSettingsRecord => w !== null);
        await tx.table('waterSettings').bulkPut(water);
      });
    // Version 7: the new water card replaced the old counter. Cups logged
    // with the old counter after version 6 ran are added now, so nothing
    // logged in between is lost. Only adds cups, never removes any.
    this.version(7)
      .stores({})
      .upgrade(async (tx) => {
        const logs = (await tx.table('dailyLogs').toArray()) as DailyLog[];
        const waterDays = tx.table('waterDays');
        for (const log of logs) {
          const fromOld = waterDayFromOldLog(log);
          if (!fromOld) continue;
          const current = (await waterDays.get(fromOld.id)) as WaterDay | undefined;
          if (!current) {
            await waterDays.put(fromOld);
          } else if (fromOld.entries.length > current.entries.length) {
            const missing = fromOld.entries.slice(current.entries.length);
            await waterDays.put({ ...current, entries: [...current.entries, ...missing], updatedAt: fromOld.updatedAt });
          }
        }
      });
    // Version 8: check-ins for spots that aren't body map areas (knees, feet...).
    this.version(8).stores({
      spotCheckIns: 'id, userId, [userId+date]',
    });
    // Version 9: the Movement card on Today (one entry per thing done, plus
    // custom cardio picks). Old daily-log movement fields are left in place.
    this.version(9).stores({
      movementEntries: 'id, userId, [userId+date]',
      movementPrefs: 'id, userId',
    });
    // Version 10: the Food card on Today (one entry per meal, plus saved
    // meals for one-tap logging). The old "What I ate" text is left in place.
    this.version(10).stores({
      mealEntries: 'id, userId, [userId+date]',
      foodPrefs: 'id, userId',
    });
    // Version 11: workouts built or edited on the Move tab and saved with a name.
    this.version(11).stores({
      savedWorkouts: 'id, userId',
    });
    // Version 12: Runner sessions (walk-to-run plan on the Move tab).
    this.version(12).stores({
      runSessions: 'id, userId, [userId+date]',
    });
    // Version 13: the Mind tab (settings, starter kit, and one record per skill used).
    this.version(13).stores({
      mindPrefs: 'id, userId',
      mindSessions: 'id, userId, [userId+date]',
    });
    // Version 14: the Mind tab's journal.
    this.version(14).stores({
      journalEntries: 'id, userId, [userId+date]',
    });
    // Version 15: Reminders (check-ins, custom reminders, check-backs, "Bug me" settings).
    this.version(15).stores({
      reminders: 'id, userId',
      reminderLog: 'id, userId, reminderId',
      reminderPrefs: 'id, userId',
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
    const log = await this.db.dailyLogs.where('[userId+date]').equals([this.userId, date]).first();
    return log && withLogDefaults(log);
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
    const logs = (await this.db.dailyLogs.where('userId').equals(this.userId).toArray()).map(withLogDefaults);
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
    entry: Pick<BodyCheckIn, 'date' | 'zone' | 'fine' | 'feel' | 'followUps' | 'savedAt' | 'parts'>,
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
        ...(entry.parts?.length ? { parts: [...entry.parts] } : {}),
      };
      await this.db.bodyCheckIns.put(record);
      return record;
    });
    this.emit('bodyCheckIns');
    return saved;
  }

  async getSpotCheckIns(date: ISODate): Promise<SpotCheckIn[]> {
    return this.db.spotCheckIns.where('[userId+date]').equals([this.userId, date]).toArray();
  }

  async saveSpotCheckIn(
    entry: Pick<SpotCheckIn, 'date' | 'spot' | 'fine' | 'feel' | 'followUps' | 'savedAt' | 'parts'>,
  ): Promise<SpotCheckIn> {
    if (!isValidISODate(entry.date)) throw new Error(`Invalid date: ${entry.date}`);
    const id = spotCheckInId(this.userId, entry.date, entry.spot);
    const saved = await this.db.transaction('rw', this.db.spotCheckIns, async () => {
      const now = new Date().toISOString();
      const existing = await this.db.spotCheckIns.get(id);
      const record: SpotCheckIn = {
        id,
        userId: this.userId,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        date: entry.date,
        spot: entry.spot,
        fine: entry.fine,
        feel: { ...entry.feel },
        followUps: { ...entry.followUps },
        savedAt: entry.savedAt,
        ...(entry.parts?.length ? { parts: [...entry.parts] } : {}),
      };
      await this.db.spotCheckIns.put(record);
      return record;
    });
    this.emit('spotCheckIns');
    return saved;
  }

  async listWorkouts(sinceDate: ISODate): Promise<WorkoutRecord[]> {
    const rows = await this.db.workouts
      .where('[userId+date]')
      .between([this.userId, sinceDate], [this.userId, Dexie.maxKey], true, true)
      .toArray();
    return rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  }

  // ---------- Daily Quote ----------

  async getQuotePrefs(): Promise<QuotePrefsRecord | undefined> {
    return this.db.quotePrefs.get(quotePrefsId(this.userId));
  }

  async saveQuotePrefs(prefs: { interests: string[]; faiths: string[] }): Promise<QuotePrefsRecord> {
    const saved = await this.db.transaction('rw', this.db.quotePrefs, async () => {
      const now = new Date().toISOString();
      const existing = await this.getQuotePrefs();
      const record: QuotePrefsRecord = {
        id: quotePrefsId(this.userId),
        userId: this.userId,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        interests: [...prefs.interests],
        faiths: [...prefs.faiths],
        rotation: 'even',
      };
      await this.db.quotePrefs.put(record);
      return record;
    });
    this.emit('quotePrefs');
    return saved;
  }

  async getQuoteDay(date: ISODate): Promise<QuoteDayRecord | undefined> {
    return this.db.quoteDays.get(quoteDayId(this.userId, date));
  }

  async saveQuoteDay(entry: { date: ISODate; quoteId: string; skips: number }): Promise<QuoteDayRecord> {
    if (!isValidISODate(entry.date)) throw new Error(`Invalid date: ${entry.date}`);
    const id = quoteDayId(this.userId, entry.date);
    const saved = await this.db.transaction('rw', this.db.quoteDays, async () => {
      const now = new Date().toISOString();
      const existing = await this.db.quoteDays.get(id);
      const record: QuoteDayRecord = {
        id,
        userId: this.userId,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        date: entry.date,
        quoteId: entry.quoteId,
        skips: entry.skips,
      };
      await this.db.quoteDays.put(record);
      return record;
    });
    this.emit('quoteDays');
    return saved;
  }

  async recentQuoteIds(limit: number): Promise<string[]> {
    if (limit <= 0) return [];
    const rows = await this.db.quoteDays
      .where('[userId+date]')
      .between([this.userId, Dexie.minKey], [this.userId, Dexie.maxKey])
      .reverse()
      .limit(limit)
      .toArray();
    return rows.map((r) => r.quoteId);
  }

  async listQuoteFavorites(): Promise<string[]> {
    const rows = await this.db.quoteFavorites
      .where('[userId+updatedAt]')
      .between([this.userId, Dexie.minKey], [this.userId, Dexie.maxKey])
      .reverse()
      .toArray();
    return rows.map((r) => r.quoteId);
  }

  async setQuoteFavorite(quoteId: string, on: boolean): Promise<void> {
    const id = quoteFavoriteId(this.userId, quoteId);
    if (on) {
      const now = new Date().toISOString();
      await this.db.quoteFavorites.put({ id, userId: this.userId, createdAt: now, updatedAt: now, quoteId });
    } else {
      await this.db.quoteFavorites.delete(id);
    }
    this.emit('quoteFavorites');
  }

  // ---------- Goals ----------

  async getGoalPrefs(): Promise<GoalPrefsRecord | undefined> {
    return this.db.goalPrefs.get(goalPrefsId(this.userId));
  }

  async saveGoalPrefs(goals: string[]): Promise<GoalPrefsRecord> {
    const saved = await this.db.transaction('rw', this.db.goalPrefs, async () => {
      const now = new Date().toISOString();
      const existing = await this.getGoalPrefs();
      const record: GoalPrefsRecord = {
        id: goalPrefsId(this.userId),
        userId: this.userId,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        goals: [...new Set(goals)],
      };
      await this.db.goalPrefs.put(record);
      return record;
    });
    this.emit('goalPrefs');
    return saved;
  }

  // ---------- Water ----------

  async getWaterSettings(): Promise<WaterSettingsRecord | undefined> {
    return this.db.waterSettings.get(waterSettingsId(this.userId));
  }

  async saveWaterSettings(
    s: Pick<WaterSettingsRecord, 'unit' | 'cupSize' | 'goalCups'>,
  ): Promise<WaterSettingsRecord> {
    if (!(s.cupSize > 0) || !(s.goalCups > 0)) throw new Error('Cup size and goal must be above 0.');
    const saved = await this.db.transaction('rw', this.db.waterSettings, async () => {
      const now = new Date().toISOString();
      const existing = await this.getWaterSettings();
      const record: WaterSettingsRecord = {
        id: waterSettingsId(this.userId),
        userId: this.userId,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        unit: s.unit,
        cupSize: s.cupSize,
        goalCups: s.goalCups,
      };
      await this.db.waterSettings.put(record);
      return record;
    });
    this.emit('waterSettings');
    return saved;
  }

  async getWaterDay(date: ISODate): Promise<WaterDay | undefined> {
    return this.db.waterDays.get(waterDayId(this.userId, date));
  }

  async listWaterDays(): Promise<WaterDay[]> {
    const rows = await this.db.waterDays
      .where('[userId+date]')
      .between([this.userId, Dexie.minKey], [this.userId, Dexie.maxKey])
      .reverse()
      .toArray();
    return rows;
  }

  async saveWaterDay(date: ISODate, entries: WaterEntry[]): Promise<WaterDay> {
    if (!isValidISODate(date)) throw new Error(`Invalid date: ${date}`);
    const id = waterDayId(this.userId, date);
    const saved = await this.db.transaction('rw', this.db.waterDays, async () => {
      const now = new Date().toISOString();
      const existing = await this.db.waterDays.get(id);
      const record: WaterDay = {
        id,
        userId: this.userId,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        date,
        entries: entries.map((e) => ({ at: e.at, amountMl: e.amountMl })),
      };
      await this.db.waterDays.put(record);
      return record;
    });
    this.emit('waterDays');
    return saved;
  }

  async saveWorkout(
    entry: Pick<WorkoutRecord, 'date' | 'zones' | 'intensity' | 'source'> & { key?: string },
  ): Promise<WorkoutRecord> {
    if (!isValidISODate(entry.date)) throw new Error(`Invalid date: ${entry.date}`);
    if (entry.zones.length === 0) throw new Error('A workout needs at least one area.');
    const id = entry.key ? `${this.userId}:${entry.date}:${entry.key}` : newId();
    const saved = await this.db.transaction('rw', this.db.workouts, async () => {
      const now = new Date().toISOString();
      const existing = await this.db.workouts.get(id);
      const record: WorkoutRecord = {
        id,
        userId: this.userId,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        date: entry.date,
        zones: [...new Set(entry.zones)],
        ...(entry.intensity ? { intensity: entry.intensity } : {}),
        source: entry.source,
      };
      await this.db.workouts.put(record);
      return record;
    });
    this.emit('workouts');
    return saved;
  }

  async deleteWorkout(date: ISODate, key: string): Promise<void> {
    await this.db.workouts.delete(`${this.userId}:${date}:${key}`);
    this.emit('workouts');
  }

  // ---------- Movement ----------

  async listMovementEntries(): Promise<MovementEntry[]> {
    const rows = await this.db.movementEntries.where('userId').equals(this.userId).toArray();
    return rows.sort((a, b) =>
      a.date !== b.date ? (a.date < b.date ? 1 : -1) : a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0,
    );
  }

  async addMovementEntry(
    entry: Pick<MovementEntry, 'date' | 'type' | 'activity' | 'minutes' | 'bodyParts' | 'source' | 'moveId' | 'lifts'>,
  ): Promise<MovementEntry> {
    const now = new Date().toISOString();
    const record = normalizeMovementEntry(
      { ...entry, id: newId(), createdAt: now, updatedAt: now },
      this.userId,
    );
    if (!record) throw new Error('That movement is missing something (date, minutes, activity, or body parts).');
    await this.db.movementEntries.put(record);
    this.emit('movementEntries');
    return record;
  }

  async deleteMovementEntry(id: string): Promise<void> {
    const found = await this.db.movementEntries.get(id);
    if (!found || found.userId !== this.userId) return;
    await this.db.movementEntries.delete(id);
    this.emit('movementEntries');
  }

  async getMovementPrefs(): Promise<MovementPrefsRecord | undefined> {
    return this.db.movementPrefs.get(movementPrefsId(this.userId));
  }

  async saveMovementPrefs(
    p: Partial<Pick<MovementPrefsRecord, 'customCardio' | 'routineSwaps' | 'dayLevel' | 'equipment' | 'runner' | 'wgerPicks'>>,
  ): Promise<MovementPrefsRecord> {
    const saved = await this.db.transaction('rw', this.db.movementPrefs, async () => {
      const now = new Date().toISOString();
      const existing = await this.getMovementPrefs();
      const record = normalizeMovementPrefs(
        { ...existing, ...p, createdAt: existing?.createdAt ?? now, updatedAt: now },
        this.userId,
      )!;
      await this.db.movementPrefs.put(record);
      return record;
    });
    this.emit('movementPrefs');
    return saved;
  }

  async listSavedWorkouts(): Promise<SavedWorkout[]> {
    const rows = await this.db.savedWorkouts.where('userId').equals(this.userId).toArray();
    return rows.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0));
  }

  async saveWorkoutPlan(
    w: Pick<SavedWorkout, 'name' | 'level' | 'minutes' | 'steps'> & { id?: string },
  ): Promise<SavedWorkout> {
    const now = new Date().toISOString();
    const existing = w.id ? await this.db.savedWorkouts.get(w.id) : undefined;
    const keep = existing && existing.userId === this.userId ? existing : undefined;
    const record = normalizeSavedWorkout(
      { ...w, id: keep?.id ?? newId(), createdAt: keep?.createdAt ?? now, updatedAt: now },
      this.userId,
    );
    if (!record) throw new Error('A saved workout needs a name and at least one move.');
    await this.db.savedWorkouts.put(record);
    this.emit('savedWorkouts');
    return record;
  }

  async listRunSessions(): Promise<RunSession[]> {
    const rows = await this.db.runSessions.where('userId').equals(this.userId).toArray();
    return rows.sort((a, b) =>
      a.date !== b.date ? (a.date < b.date ? 1 : -1) : a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0,
    );
  }

  async addRunSession(r: Omit<RunSession, 'id' | 'userId' | 'createdAt' | 'updatedAt'>): Promise<RunSession> {
    const now = new Date().toISOString();
    const record = normalizeRunSession({ ...r, id: newId(), createdAt: now, updatedAt: now }, this.userId);
    if (!record) throw new Error('That run is missing its date, week, or minutes.');
    await this.db.runSessions.put(record);
    this.emit('runSessions');
    return record;
  }

  // ---------- Mind ----------

  async getMindPrefs(): Promise<MindPrefsRecord | undefined> {
    return this.db.mindPrefs.get(mindPrefsId(this.userId));
  }

  async saveMindPrefs(
    p: Partial<Pick<MindPrefsRecord, 'starterSeen' | 'starterAnswers' | 'starterKit' | 'vibrate' | 'skillSettings' | 'lifeMap'>>,
  ): Promise<MindPrefsRecord> {
    const saved = await this.db.transaction('rw', this.db.mindPrefs, async () => {
      const now = new Date().toISOString();
      const existing = await this.getMindPrefs();
      const record = normalizeMindPrefs(
        { ...existing, ...p, createdAt: existing?.createdAt ?? now, updatedAt: now },
        this.userId,
      )!;
      await this.db.mindPrefs.put(record);
      return record;
    });
    this.emit('mindPrefs');
    return saved;
  }

  async listMindSessions(): Promise<MindSession[]> {
    const rows = await this.db.mindSessions.where('userId').equals(this.userId).toArray();
    return rows.sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
  }

  async addMindSession(
    m: Pick<MindSession, 'date' | 'skillId' | 'minutes' | 'completed' | 'helped'> & Partial<Pick<MindSession, 'feelings' | 'note' | 'details'>>,
  ): Promise<MindSession> {
    const now = new Date().toISOString();
    const record = normalizeMindSession({ ...m, id: newId(), createdAt: now, updatedAt: now }, this.userId);
    if (!record) throw new Error('That skill session is missing its date or skill.');
    await this.db.mindSessions.put(record);
    this.emit('mindSessions');
    return record;
  }

  async setMindSessionNote(id: string, note: string): Promise<void> {
    const found = await this.db.mindSessions.get(id);
    if (!found || found.userId !== this.userId) return;
    await this.db.mindSessions.put({ ...found, note: note.trim().slice(0, 2000), updatedAt: new Date().toISOString() });
    this.emit('mindSessions');
  }

  async setMindSessionHelped(id: string, helped: MindHelped | null): Promise<void> {
    const found = await this.db.mindSessions.get(id);
    if (!found || found.userId !== this.userId) return;
    await this.db.mindSessions.put({ ...found, helped, updatedAt: new Date().toISOString() });
    this.emit('mindSessions');
  }

  // ---------- Journal ----------

  async listJournalEntries(): Promise<JournalEntry[]> {
    const rows = await this.db.journalEntries.where('userId').equals(this.userId).toArray();
    return rows.sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
  }

  async saveJournalEntry(e: Pick<JournalEntry, 'date' | 'kind' | 'prompt' | 'text' | 'mood'> & { id?: string }): Promise<JournalEntry> {
    const saved = await this.db.transaction('rw', this.db.journalEntries, async () => {
      const now = new Date().toISOString();
      const old = e.id ? await this.db.journalEntries.get(e.id) : undefined;
      const mine = old && old.userId === this.userId ? old : undefined;
      const record = normalizeJournalEntry(
        { ...e, id: mine?.id ?? newId(), createdAt: mine?.createdAt ?? now, updatedAt: now },
        this.userId,
      );
      if (!record) throw new Error('A journal entry needs some text.');
      await this.db.journalEntries.put(record);
      return record;
    });
    this.emit('journalEntries');
    return saved;
  }

  async deleteJournalEntry(id: string): Promise<void> {
    const found = await this.db.journalEntries.get(id);
    if (!found || found.userId !== this.userId) return;
    await this.db.journalEntries.delete(id);
    this.emit('journalEntries');
  }

  async deleteRunSession(id: string): Promise<void> {
    const found = await this.db.runSessions.get(id);
    if (!found || found.userId !== this.userId) return;
    await this.db.runSessions.delete(id);
    this.emit('runSessions');
  }

  async deleteSavedWorkout(id: string): Promise<void> {
    const found = await this.db.savedWorkouts.get(id);
    if (!found || found.userId !== this.userId) return;
    await this.db.savedWorkouts.delete(id);
    this.emit('savedWorkouts');
  }

  // ---------- Food ----------

  async listMealEntries(): Promise<MealEntry[]> {
    const stored = await this.db.mealEntries.where('userId').equals(this.userId).toArray();
    // Normalizing on read turns meals logged in the first version into the current shape.
    const rows = stored.map((r) => normalizeMealEntry({ ...r }, this.userId)).filter((m): m is MealEntry => m !== null);
    return rows.sort((a, b) =>
      a.date !== b.date ? (a.date < b.date ? 1 : -1) : a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0,
    );
  }

  async addMealEntry(entry: NewMealEntry): Promise<MealEntry> {
    const now = new Date().toISOString();
    const record = normalizeMealEntry({ ...entry, id: newId(), createdAt: now, updatedAt: now }, this.userId);
    if (!record) throw new Error('That meal is missing something (date, which meal, or what it was).');
    await this.db.mealEntries.put(record);
    this.emit('mealEntries');
    return record;
  }

  async setMealFeel(id: string, feel: MealFeel[] | null): Promise<void> {
    const found = await this.db.mealEntries.get(id);
    if (!found || found.userId !== this.userId) return;
    const record = normalizeMealEntry({ ...found, feel: feel ?? null, sat: undefined, updatedAt: new Date().toISOString() }, this.userId);
    if (record) await this.db.mealEntries.put(record);
    this.emit('mealEntries');
  }

  async deleteMealEntry(id: string): Promise<void> {
    const found = await this.db.mealEntries.get(id);
    if (!found || found.userId !== this.userId) return;
    await this.db.mealEntries.delete(id);
    this.emit('mealEntries');
  }

  async getFoodPrefs(): Promise<FoodPrefsRecord | undefined> {
    const found = await this.db.foodPrefs.get(foodPrefsId(this.userId));
    return found ? (normalizeFoodPrefs({ ...found }, this.userId) ?? undefined) : undefined;
  }

  async saveFoodPrefs(p: Partial<Pick<FoodPrefsRecord, 'savedMeals' | 'open' | 'avoid'>>): Promise<FoodPrefsRecord> {
    const saved = await this.db.transaction('rw', this.db.foodPrefs, async () => {
      const now = new Date().toISOString();
      const existing = await this.getFoodPrefs();
      const record = normalizeFoodPrefs(
        { ...existing, ...p, createdAt: existing?.createdAt ?? now, updatedAt: now },
        this.userId,
      )!;
      await this.db.foodPrefs.put(record);
      return record;
    });
    this.emit('foodPrefs');
    return saved;
  }

  // ---------- Reminders ----------

  async listReminders(): Promise<Reminder[]> {
    const rows = await this.db.reminders.where('userId').equals(this.userId).toArray();
    return rows.sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0));
  }

  async saveReminder(r: ReminderInput): Promise<Reminder> {
    const saved = await this.db.transaction('rw', this.db.reminders, async () => {
      const now = new Date().toISOString();
      const old = r.id ? await this.db.reminders.get(r.id) : undefined;
      if (old && old.userId !== this.userId) throw new Error('That reminder belongs to someone else.');
      const record = normalizeReminder(
        { ...r, id: r.id || newId(), createdAt: old?.createdAt ?? now, updatedAt: now },
        this.userId,
      );
      if (!record) throw new Error('A reminder needs a name and a time.');
      await this.db.reminders.put(record);
      return record;
    });
    this.emit('reminders');
    return saved;
  }

  async deleteReminder(id: string): Promise<void> {
    const found = await this.db.reminders.get(id);
    if (!found || found.userId !== this.userId) return;
    await this.db.transaction('rw', this.db.reminders, this.db.reminderLog, async () => {
      await this.db.reminders.delete(id);
      await this.db.reminderLog.where('reminderId').equals(id).delete();
    });
    this.emit('reminders');
    this.emit('reminderLog');
  }

  async listReminderLog(): Promise<ReminderLogEntry[]> {
    return this.db.reminderLog.where('userId').equals(this.userId).toArray();
  }

  async setReminderStatus(reminderId: string, occurrence: string, status: ReminderStatus, snoozeUntil: string | null = null): Promise<void> {
    const id = reminderLogId(this.userId, reminderId, occurrence);
    const old = await this.db.reminderLog.get(id);
    const now = new Date().toISOString();
    const record = normalizeReminderLogEntry(
      { reminderId, occurrence, status, snoozeUntil, createdAt: old?.createdAt ?? now, updatedAt: now },
      this.userId,
    );
    if (!record) return;
    await this.db.reminderLog.put(record);
    this.emit('reminderLog');
  }

  async getReminderPrefs(): Promise<ReminderPrefsRecord | undefined> {
    return this.db.reminderPrefs.get(reminderPrefsId(this.userId));
  }

  async saveReminderPrefs(p: Partial<Pick<ReminderPrefsRecord, 'nagEveryMin' | 'nagMaxTimes'>>): Promise<ReminderPrefsRecord> {
    const old = await this.getReminderPrefs();
    const record = normalizeReminderPrefs({ ...(old ?? {}), ...p, updatedAt: new Date().toISOString() }, this.userId);
    await this.db.reminderPrefs.put(record);
    this.emit('reminderPrefs');
    return record;
  }

  // ---------- Backup ----------

  async exportAll(): Promise<BackupFile> {
    const mine = <T,>(t: Table<T, string>) => t.where('userId').equals(this.userId).toArray();
    const [
      dailyLogs,
      settings,
      bodyCheckIns,
      workouts,
      quotePrefs,
      quoteDays,
      quoteFavorites,
      goalPrefs,
      waterSettings,
      waterDays,
      spotCheckIns,
      movementEntries,
      movementPrefs,
      mealEntries,
      foodPrefs,
      savedWorkouts,
      runSessions,
      mindPrefs,
      mindSessions,
      journalEntries,
      reminders,
      reminderLog,
      reminderPrefs,
    ] =
      await Promise.all([
        this.listDailyLogs(),
        mine(this.db.settings),
        mine(this.db.bodyCheckIns),
        mine(this.db.workouts),
        mine(this.db.quotePrefs),
        mine(this.db.quoteDays),
        mine(this.db.quoteFavorites),
        mine(this.db.goalPrefs),
        mine(this.db.waterSettings),
        mine(this.db.waterDays),
        mine(this.db.spotCheckIns),
        mine(this.db.movementEntries),
        mine(this.db.movementPrefs),
        mine(this.db.mealEntries),
        mine(this.db.foodPrefs),
        mine(this.db.savedWorkouts),
        mine(this.db.runSessions),
        mine(this.db.mindPrefs),
        mine(this.db.mindSessions),
        mine(this.db.journalEntries),
        mine(this.db.reminders),
        mine(this.db.reminderLog),
        mine(this.db.reminderPrefs),
      ]);
    return {
      app: 'body-by-devin',
      backupVersion: 1,
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      data: {
        dailyLogs, settings, bodyCheckIns, workouts, quotePrefs, quoteDays, quoteFavorites, goalPrefs,
        waterSettings, waterDays, movementEntries, movementPrefs, spotCheckIns, mealEntries, foodPrefs,
        savedWorkouts,
        runSessions,
        mindPrefs,
        mindSessions,
        journalEntries,
        reminders,
        reminderLog,
        reminderPrefs,
      },
    };
  }

  async importAll(file: unknown): Promise<ImportCounts> {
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
    // Older backups (schema 1 and 2) have no Daily Quote data. Then the quote
    // data already on this device is kept, so nobody has to redo the setup.
    const hasQuotes = parsed.hasQuotes;
    const quotePrefsRaw = parsed.data.quotePrefs[0];
    const quotePrefs = quotePrefsRaw ? normalizeQuotePrefs(quotePrefsRaw, this.userId) : null;
    const quoteDays = new Map(
      parsed.data.quoteDays
        .map((r) => normalizeQuoteDay(r, this.userId))
        .filter((d): d is QuoteDayRecord => d !== null)
        .map((d) => [d.id, d]),
    );
    const quoteFavorites = new Map(
      parsed.data.quoteFavorites
        .map((r) => normalizeQuoteFavorite(r, this.userId))
        .filter((f): f is QuoteFavoriteRecord => f !== null)
        .map((f) => [f.id, f]),
    );

    // Backups made before Your goals existed keep the picks on this device.
    const goalPrefsRaw = parsed.data.goalPrefs[0];
    const goalPrefs = goalPrefsRaw ? normalizeGoalPrefs(goalPrefsRaw, this.userId) : null;

    // Water. Backups from before the water tracker (schema 4 and older)
    // get their water days from the old daily-log counter instead.
    const waterSettingsRaw = parsed.data.waterSettings[0];
    const waterSettings = parsed.hasWater
      ? waterSettingsRaw
        ? normalizeWaterSettings(waterSettingsRaw, this.userId)
        : null
      : settings
        ? waterSettingsFromOld(this.userId, settings.waterGoalCups)
        : null;
    const waterDays = new Map(
      (parsed.hasWater
        ? parsed.data.waterDays.map((r) => normalizeWaterDay(r, this.userId))
        : [...byDate.values()].map(waterDayFromOldLog)
      )
        .filter((d): d is WaterDay => d !== null)
        .map((d) => [d.id, d]),
    );

    // Backups made before other spots existed keep the ones on this device.
    const spots = new Map(
      parsed.data.spotCheckIns
        .map((r) => normalizeSpotCheckIn(r, this.userId))
        .filter((c): c is SpotCheckIn => c !== null)
        .map((c) => [c.id, c]),
    );
    // Movement. Backups made before the Movement card keep the movement data on this device.
    const hasMovement = parsed.hasMovement;
    const hasSavedWorkouts = parsed.hasSavedWorkouts;
    const hasRuns = parsed.hasRuns;
    const runSessions = new Map(
      parsed.data.runSessions
        .map((r) => normalizeRunSession(r, this.userId))
        .filter((r): r is RunSession => r !== null)
        .map((r) => [r.id, r]),
    );
    const savedWorkouts = new Map(
      parsed.data.savedWorkouts
        .map((r) => normalizeSavedWorkout(r, this.userId))
        .filter((w): w is SavedWorkout => w !== null)
        .map((w) => [w.id, w]),
    );
    const movementEntries = new Map(
      parsed.data.movementEntries
        .map((r) => normalizeMovementEntry(r, this.userId))
        .filter((m): m is MovementEntry => m !== null)
        .map((m) => [m.id, m]),
    );
    const movementPrefsRaw = parsed.data.movementPrefs[0];
    const movementPrefs = movementPrefsRaw ? normalizeMovementPrefs(movementPrefsRaw, this.userId) : null;

    // Food. Backups made before the Food card keep the food data on this device.
    const hasFood = parsed.hasFood;
    const mealEntries = new Map(
      parsed.data.mealEntries
        .map((r) => normalizeMealEntry(r, this.userId))
        .filter((m): m is MealEntry => m !== null)
        .map((m) => [m.id, m]),
    );
    const foodPrefsRaw = parsed.data.foodPrefs[0];
    const foodPrefs = foodPrefsRaw ? normalizeFoodPrefs(foodPrefsRaw, this.userId) : null;

    // Mind. Backups made before the Mind tab keep the Mind data on this device.
    const hasMind = parsed.hasMind;
    const mindSessions = new Map(
      parsed.data.mindSessions
        .map((r) => normalizeMindSession(r, this.userId))
        .filter((m): m is MindSession => m !== null)
        .map((m) => [m.id, m]),
    );
    const mindPrefsRaw = parsed.data.mindPrefs[0];
    const mindPrefs = mindPrefsRaw ? normalizeMindPrefs(mindPrefsRaw, this.userId) : null;

    // Journal. Backups made before the journal keep it on this device.
    const hasJournal = parsed.hasJournal;
    const journalEntries = new Map(
      parsed.data.journalEntries
        .map((r) => normalizeJournalEntry(r, this.userId))
        .filter((j): j is JournalEntry => j !== null)
        .map((j) => [j.id, j]),
    );

    // Reminders. Backups made before Reminders keep them on this device.
    const hasReminders = parsed.hasReminders;
    const reminders = new Map(
      parsed.data.reminders
        .map((r) => normalizeReminder(r, this.userId))
        .filter((r): r is Reminder => r !== null)
        .map((r) => [r.id, r]),
    );
    const reminderLog = new Map(
      parsed.data.reminderLog
        .map((r) => normalizeReminderLogEntry(r, this.userId))
        .filter((r): r is ReminderLogEntry => r !== null)
        .map((r) => [r.id, r]),
    );
    const reminderPrefsRaw = parsed.data.reminderPrefs[0];
    const reminderPrefs = reminderPrefsRaw ? normalizeReminderPrefs(reminderPrefsRaw, this.userId) : null;

    const tables = [
      this.db.dailyLogs,
      this.db.settings,
      this.db.bodyCheckIns,
      this.db.workouts,
      this.db.quotePrefs,
      this.db.quoteDays,
      this.db.quoteFavorites,
      this.db.goalPrefs,
      this.db.waterSettings,
      this.db.waterDays,
      this.db.spotCheckIns,
      this.db.movementEntries,
      this.db.movementPrefs,
      this.db.mealEntries,
      this.db.foodPrefs,
      this.db.savedWorkouts,
      this.db.runSessions,
      this.db.mindPrefs,
      this.db.mindSessions,
      this.db.journalEntries,
      this.db.reminders,
      this.db.reminderLog,
      this.db.reminderPrefs,
    ];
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
      if (hasQuotes) {
        if (quotePrefs) await this.db.quotePrefs.put(quotePrefs);
        await this.db.quoteDays.where('userId').equals(this.userId).delete();
        await this.db.quoteDays.bulkPut([...quoteDays.values()]);
        await this.db.quoteFavorites.where('userId').equals(this.userId).delete();
        await this.db.quoteFavorites.bulkPut([...quoteFavorites.values()]);
      }
      if (goalPrefs) await this.db.goalPrefs.put(goalPrefs);
      if (waterSettings) await this.db.waterSettings.put(waterSettings);
      await this.db.waterDays.where('userId').equals(this.userId).delete();
      await this.db.waterDays.bulkPut([...waterDays.values()]);
      if (parsed.hasSpots) {
        await this.db.spotCheckIns.where('userId').equals(this.userId).delete();
        await this.db.spotCheckIns.bulkPut([...spots.values()]);
      }
      if (hasMovement) {
        await this.db.movementEntries.where('userId').equals(this.userId).delete();
        await this.db.movementEntries.bulkPut([...movementEntries.values()]);
        if (movementPrefs) await this.db.movementPrefs.put(movementPrefs);
      }
      if (hasSavedWorkouts) {
        await this.db.savedWorkouts.where('userId').equals(this.userId).delete();
        await this.db.savedWorkouts.bulkPut([...savedWorkouts.values()]);
      }
      if (hasRuns) {
        await this.db.runSessions.where('userId').equals(this.userId).delete();
        await this.db.runSessions.bulkPut([...runSessions.values()]);
      }
      if (hasJournal) {
        await this.db.journalEntries.where('userId').equals(this.userId).delete();
        await this.db.journalEntries.bulkPut([...journalEntries.values()]);
      }
      if (hasMind) {
        await this.db.mindSessions.where('userId').equals(this.userId).delete();
        await this.db.mindSessions.bulkPut([...mindSessions.values()]);
        if (mindPrefs) await this.db.mindPrefs.put(mindPrefs);
      }
      if (hasReminders) {
        await this.db.reminders.where('userId').equals(this.userId).delete();
        await this.db.reminders.bulkPut([...reminders.values()]);
        await this.db.reminderLog.where('userId').equals(this.userId).delete();
        await this.db.reminderLog.bulkPut([...reminderLog.values()]);
        if (reminderPrefs) await this.db.reminderPrefs.put(reminderPrefs);
      }
      if (hasFood) {
        await this.db.mealEntries.where('userId').equals(this.userId).delete();
        await this.db.mealEntries.bulkPut([...mealEntries.values()]);
        if (foodPrefs) await this.db.foodPrefs.put(foodPrefs);
      }
    });
    (
      [
        'dailyLogs',
        'settings',
        'bodyCheckIns',
        'workouts',
        'quotePrefs',
        'quoteDays',
        'quoteFavorites',
        'goalPrefs',
        'waterSettings',
        'waterDays',
        'spotCheckIns',
        'movementEntries',
        'movementPrefs',
        'mealEntries',
        'foodPrefs',
        'savedWorkouts',
        'runSessions',
        'mindPrefs',
        'mindSessions',
        'journalEntries',
        'reminders',
        'reminderLog',
        'reminderPrefs',
      ] as const
    ).forEach((c) => this.emit(c));
    return {
      dailyLogs: byDate.size,
      bodyCheckIns: checkIns.size,
      workouts: workouts.length,
      quoteDays: hasQuotes ? quoteDays.size : 0,
      quoteFavorites: hasQuotes ? quoteFavorites.size : 0,
      goals: goalPrefs ? goalPrefs.goals.length : 0,
      waterDays: waterDays.size,
      spotCheckIns: parsed.hasSpots ? spots.size : 0,
      movementEntries: hasMovement ? movementEntries.size : 0,
      mealEntries: hasFood ? mealEntries.size : 0,
      savedWorkouts: hasSavedWorkouts ? savedWorkouts.size : 0,
      runSessions: hasRuns ? runSessions.size : 0,
      mindSessions: hasMind ? mindSessions.size : 0,
      journalEntries: hasJournal ? journalEntries.size : 0,
      reminders: hasReminders ? reminders.size : 0,
    };
  }

  /** For tests only. */
  async destroy(): Promise<void> {
    await this.db.delete();
  }
}

type Rows = Record<string, unknown>[];
interface RawBackup {
  /** False for backups made before Daily Quote existed. */
  hasQuotes: boolean;
  /** False for backups made before the water tracker existed. */
  hasWater: boolean;
  hasSpots: boolean;
  /** False for backups made before the Movement card existed. */
  hasMovement: boolean;
  /** False for backups made before saved workouts existed. */
  hasSavedWorkouts: boolean;
  /** False for backups made before the Runner existed. */
  hasRuns: boolean;
  /** False for backups made before the Food card existed. */
  hasFood: boolean;
  /** False for backups made before the Mind tab existed. */
  hasMind: boolean;
  /** False for backups made before the journal existed. */
  hasJournal: boolean;
  /** False for backups made before Reminders existed. */
  hasReminders: boolean;
  data: {
    dailyLogs: Rows;
    settings: Rows;
    bodyCheckIns: Rows;
    workouts: Rows;
    quotePrefs: Rows;
    quoteDays: Rows;
    quoteFavorites: Rows;
    goalPrefs: Rows;
    waterSettings: Rows;
    waterDays: Rows;
    spotCheckIns: Rows;
    movementEntries: Rows;
    movementPrefs: Rows;
    mealEntries: Rows;
    foodPrefs: Rows;
    savedWorkouts: Rows;
    runSessions: Rows;
    mindPrefs: Rows;
    mindSessions: Rows;
    journalEntries: Rows;
    reminders: Rows;
    reminderLog: Rows;
    reminderPrefs: Rows;
  };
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
  const {
    dailyLogs,
    settings,
    bodyCheckIns,
    workouts,
    quotePrefs,
    quoteDays,
    quoteFavorites,
    goalPrefs,
    waterSettings,
    waterDays,
    spotCheckIns,
    movementEntries,
    movementPrefs,
    mealEntries,
    foodPrefs,
    savedWorkouts,
    runSessions,
    mindPrefs,
    mindSessions,
    journalEntries,
    reminders,
    reminderLog,
    reminderPrefs,
  } = file.data;
  const rows = (v: unknown): Rows => (Array.isArray(v) ? v.filter(isObject) : []);
  if (!Array.isArray(dailyLogs)) {
    throw new Error('That backup is missing its daily logs.');
  }
  return {
    hasWater: Array.isArray(waterDays),
    hasSpots: Array.isArray(spotCheckIns),
    hasMovement: Array.isArray(movementEntries),
    hasFood: Array.isArray(mealEntries),
    hasSavedWorkouts: Array.isArray(savedWorkouts),
    hasRuns: Array.isArray(runSessions),
    hasMind: Array.isArray(mindSessions) || Array.isArray(mindPrefs),
    hasJournal: Array.isArray(journalEntries),
    hasReminders: Array.isArray(reminders),
    hasQuotes: Array.isArray(quotePrefs) || Array.isArray(quoteDays) || Array.isArray(quoteFavorites),
    data: {
      dailyLogs: rows(dailyLogs),
      settings: rows(settings),
      bodyCheckIns: rows(bodyCheckIns),
      workouts: rows(workouts),
      quotePrefs: rows(quotePrefs),
      quoteDays: rows(quoteDays),
      quoteFavorites: rows(quoteFavorites),
      goalPrefs: rows(goalPrefs),
      waterSettings: rows(waterSettings),
      waterDays: rows(waterDays),
      spotCheckIns: rows(spotCheckIns),
      movementEntries: rows(movementEntries),
      movementPrefs: rows(movementPrefs),
      mealEntries: rows(mealEntries),
      foodPrefs: rows(foodPrefs),
      savedWorkouts: rows(savedWorkouts),
      runSessions: rows(runSessions),
      mindPrefs: rows(mindPrefs),
      mindSessions: rows(mindSessions),
      journalEntries: rows(journalEntries),
      reminders: rows(reminders),
      reminderLog: rows(reminderLog),
      reminderPrefs: rows(reminderPrefs),
    },
  };
}
