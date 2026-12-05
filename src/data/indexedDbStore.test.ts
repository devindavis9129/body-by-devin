import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { IndexedDbStore } from './indexedDbStore';

let n = 0;
const stores: IndexedDbStore[] = [];
function makeStore(userId = 'local-user') {
  const s = new IndexedDbStore(userId, `test-db-${n++}`);
  stores.push(s);
  return s;
}
afterEach(async () => {
  await Promise.all(stores.splice(0).map((s) => s.destroy()));
});

describe('daily logs', () => {
  it('starts empty', async () => {
    const s = makeStore();
    expect(await s.listDailyLogs()).toEqual([]);
    expect(await s.getDailyLog('2026-12-01')).toBeUndefined();
  });

  it('creates one log per day and merges later edits into it', async () => {
    const s = makeStore();
    const first = await s.saveDailyLog('2026-12-01', { sleepHours: 7 });
    const second = await s.saveDailyLog('2026-12-01', { mood: 4, waterCups: 3 });
    expect(second.id).toBe(first.id);
    expect(second.userId).toBe('local-user');
    expect(second).toMatchObject({ sleepHours: 7, mood: 4, waterCups: 3, meals: '' });
    expect(await s.listDailyLogs()).toHaveLength(1);
  });

  it('lists newest first', async () => {
    const s = makeStore();
    await s.saveDailyLog('2026-11-29', { notes: 'a' });
    await s.saveDailyLog('2026-12-01', { notes: 'b' });
    await s.saveDailyLog('2026-11-30', { notes: 'c' });
    expect((await s.listDailyLogs()).map((l) => l.date)).toEqual([
      '2026-12-01',
      '2026-11-30',
      '2026-11-29',
    ]);
  });

  it('handles rapid saves to the same day without duplicates', async () => {
    const s = makeStore();
    await Promise.all([
      s.saveDailyLog('2026-12-02', { wins: 'x' }),
      s.saveDailyLog('2026-12-02', { notes: 'y' }),
    ]);
    const logs = await s.listDailyLogs();
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({ wins: 'x', notes: 'y' });
  });

  it('rejects bad dates', async () => {
    const s = makeStore();
    await expect(s.saveDailyLog('2026-13-45', {})).rejects.toThrow();
  });
});

describe('settings', () => {
  it('has sensible defaults and saves changes', async () => {
    const s = makeStore();
    const d = await s.getSettings();
    expect(d).toMatchObject({ userId: 'local-user', onboardedAt: null, waterGoalCups: 8, theme: 'system' });
    await s.updateSettings({ theme: 'dark', waterGoalCups: 10 });
    expect(await s.getSettings()).toMatchObject({ theme: 'dark', waterGoalCups: 10 });
  });
});

describe('backup', () => {
  it('round-trips everything through export and import', async () => {
    const a = makeStore();
    await a.saveDailyLog('2026-12-01', { sleepHours: 6.5, cpapHours: 5, bloat: 2, focus: 'Walk' });
    await a.updateSettings({ waterGoalCups: 9, onboardedAt: '2026-12-01T10:00:00.000Z' });
    const file = JSON.parse(JSON.stringify(await a.exportAll()));
    expect(file.app).toBe('body-by-devin');

    const b = makeStore();
    await b.saveDailyLog('2025-01-01', { notes: 'will be replaced' });
    expect(await b.importAll(file)).toEqual({ dailyLogs: 1, bodyCheckIns: 0, workouts: 0, quoteDays: 0, quoteFavorites: 0, goals: 0, waterDays: 0, spotCheckIns: 0, movementEntries: 0, mealEntries: 0, savedWorkouts: 0, runSessions: 0, mindSessions: 0, journalEntries: 0, reminders: 0 });
    const logs = await b.listDailyLogs();
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({ date: '2026-12-01', sleepHours: 6.5, cpapHours: 5, bloat: 2, focus: 'Walk' });
    expect(await b.getSettings()).toMatchObject({ waterGoalCups: 9 });
  });

  it('assigns imported records to the current user', async () => {
    const a = makeStore('old-user');
    await a.saveDailyLog('2026-12-01', { notes: 'hi' });
    const b = makeStore('new-user');
    await b.importAll(await a.exportAll());
    expect((await b.listDailyLogs())[0].userId).toBe('new-user');
  });

  it('refuses files that are not backups, and keeps existing data', async () => {
    const s = makeStore();
    await s.saveDailyLog('2026-12-01', { notes: 'keep me' });
    await expect(s.importAll({ hello: 'world' })).rejects.toThrow(/backup/);
    await expect(s.importAll(null)).rejects.toThrow();
    expect(await s.listDailyLogs()).toHaveLength(1);
  });
});

describe('upgrades', () => {
  it('keeps existing logs when upgrading from the version 1 database', async () => {
    const { default: Dexie } = await import('dexie');
    const name = `upgrade-test-${n++}`;
    const v1 = new Dexie(name);
    v1.version(1).stores({ dailyLogs: 'id, userId, &[userId+date], updatedAt', settings: 'id, userId' });
    await v1.table('dailyLogs').put({
      id: 'old-1',
      userId: 'local-user',
      date: '2026-12-01',
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
      notes: 'from version 1',
    });
    v1.close();

    const s = new IndexedDbStore('local-user', name);
    stores.push(s);
    expect((await s.getDailyLog('2026-12-01'))?.notes).toBe('from version 1');
    await s.putCached({ key: 'k', sourceId: 'wger', payload: 1, ttlMs: 1000 });
    expect((await s.getCached('k'))?.payload).toBe(1);
  });

  it('leaves the cache out of backups and can clear it', async () => {
    const s = makeStore();
    await s.putCached({ key: 'a', sourceId: 'wger', payload: 1, ttlMs: 1000 });
    await s.putCached({ key: 'b', sourceId: 'usda-fdc', payload: 2, ttlMs: 1000 });
    expect(Object.keys((await s.exportAll()).data).sort()).toEqual([
      'bodyCheckIns',
      'dailyLogs',
      'foodPrefs',
      'goalPrefs',
      'journalEntries',
      'mealEntries',
      'mindPrefs',
      'mindSessions',
      'movementEntries',
      'movementPrefs',
      'quoteDays',
      'quoteFavorites',
      'quotePrefs',
      'reminderLog',
      'reminderPrefs',
      'reminders',
      'runSessions',
      'savedWorkouts',
      'settings',
      'spotCheckIns',
      'waterDays',
      'waterSettings',
      'workouts',
    ]);
    await s.clearCache('wger');
    expect(await s.getCached('a')).toBeUndefined();
    expect(await s.getCached('b')).toBeDefined();
  });
});

describe('body map', () => {
  const entry = (zone: 'neck' | 'hips', extra = {}) => ({
    date: '2026-12-03',
    zone,
    fine: false,
    feel: { stiff: 'mild' as const },
    followUps: {},
    savedAt: '2026-12-03T09:00:00.000Z',
    ...extra,
  });

  it('saves one check-in per zone per day, replacing earlier ones', async () => {
    const s = makeStore();
    const first = await s.saveBodyCheckIn(entry('neck'));
    const second = await s.saveBodyCheckIn(entry('neck', { feel: { sore: 'bad' } }));
    await s.saveBodyCheckIn(entry('hips'));
    expect(second.id).toBe('local-user:2026-12-03:neck');
    expect(second.createdAt).toBe(first.createdAt);
    expect(second.userId).toBe('local-user');
    const all = await s.getBodyCheckIns('2026-12-03');
    expect(all).toHaveLength(2);
    expect(all.find((c) => c.zone === 'neck')?.feel).toEqual({ sore: 'bad' });
    expect(await s.getBodyCheckIns('2026-12-04')).toEqual([]);
  });

  it('lists workouts since a date, oldest first (empty until the workout feature exists)', async () => {
    const s = makeStore();
    expect(await s.listWorkouts('2026-11-01')).toEqual([]);
  });

  it('backs up and restores body check-ins and workouts', async () => {
    const a = makeStore();
    await a.saveBodyCheckIn(entry('neck', { feel: { pain: 'moderate' }, followUps: { kind: 1 } }));
    const file = JSON.parse(JSON.stringify(await a.exportAll()));
    expect(file.schemaVersion).toBe(13);
    file.data.workouts = [
      { id: 'w1', userId: 'x', date: '2026-12-01', zones: ['hips', 'not-a-zone'], source: 'manual' },
      { id: 'w2', date: 'bad', zones: ['hips'] },
    ];
    const b = makeStore();
    expect(await b.importAll(file)).toEqual({ dailyLogs: 0, bodyCheckIns: 1, workouts: 1, quoteDays: 0, quoteFavorites: 0, goals: 0, waterDays: 0, spotCheckIns: 0, movementEntries: 0, mealEntries: 0, savedWorkouts: 0, runSessions: 0, mindSessions: 0, journalEntries: 0, reminders: 0 });
    expect((await b.getBodyCheckIns('2026-12-03'))[0]).toMatchObject({ feel: { pain: 'moderate' }, followUps: { kind: 1 } });
    expect(await b.listWorkouts('2026-11-01')).toEqual([
      expect.objectContaining({ id: 'w1', userId: 'local-user', zones: ['hips'] }),
    ]);
  });

  it('restores older backups that have no body map data', async () => {
    const s = makeStore();
    await s.saveBodyCheckIn(entry('neck'));
    const old = { app: 'body-by-devin', backupVersion: 1, schemaVersion: 1, data: { dailyLogs: [], settings: [] } };
    expect(await s.importAll(old)).toEqual({ dailyLogs: 0, bodyCheckIns: 0, workouts: 0, quoteDays: 0, quoteFavorites: 0, goals: 0, waterDays: 0, spotCheckIns: 0, movementEntries: 0, mealEntries: 0, savedWorkouts: 0, runSessions: 0, mindSessions: 0, journalEntries: 0, reminders: 0 });
  });
});

describe('body outline', () => {
  it('drops the old male/female outline choice from older saved settings', async () => {
    const old = makeStore();
    await old.importAll({ app: 'body-by-devin', schemaVersion: 1, data: { dailyLogs: [], settings: [{ theme: 'dark', bodyMapBuild: 'f' }] } });
    const settings = await old.getSettings();
    expect(settings.theme).toBe('dark');
    expect(settings).not.toHaveProperty('bodyMapBuild');
  });
});

describe('daily quote', () => {
  it('has no prefs until they are picked, then remembers them for this user', async () => {
    const s = makeStore();
    expect(await s.getQuotePrefs()).toBeUndefined();
    await s.saveQuotePrefs({ interests: ['fitness', 'rest', 'humor'], faiths: [] });
    const saved = await s.saveQuotePrefs({ interests: ['fitness', 'faith', 'humor'], faiths: ['jewish'] });
    expect(saved).toMatchObject({ userId: 'local-user', rotation: 'even', faiths: ['jewish'] });
    expect(await s.getQuotePrefs()).toEqual(saved);
  });

  it('keeps one quote per day and lists recent quote ids newest first', async () => {
    const s = makeStore();
    await s.saveQuoteDay({ date: '2026-12-01', quoteId: 'a', skips: 0 });
    await s.saveQuoteDay({ date: '2026-12-03', quoteId: 'c', skips: 0 });
    await s.saveQuoteDay({ date: '2026-12-02', quoteId: 'b', skips: 0 });
    await s.saveQuoteDay({ date: '2026-12-03', quoteId: 'c2', skips: 1 });
    expect(await s.getQuoteDay('2026-12-03')).toMatchObject({ quoteId: 'c2', skips: 1, userId: 'local-user' });
    expect(await s.recentQuoteIds(10)).toEqual(['c2', 'b', 'a']);
    expect(await s.recentQuoteIds(2)).toEqual(['c2', 'b']);
  });

  it('only sees its own user', async () => {
    const name = `test-db-${n++}`;
    const me = new IndexedDbStore('me', name);
    const other = new IndexedDbStore('other', name);
    stores.push(me);
    await other.saveQuoteDay({ date: '2026-12-01', quoteId: 'x', skips: 0 });
    await other.setQuoteFavorite('x', true);
    expect(await me.recentQuoteIds(10)).toEqual([]);
    expect(await me.listQuoteFavorites()).toEqual([]);
  });

  it('turns favorites on and off', async () => {
    const s = makeStore();
    await s.setQuoteFavorite('a', true);
    await s.setQuoteFavorite('b', true);
    await s.setQuoteFavorite('a', false);
    expect(await s.listQuoteFavorites()).toEqual(['b']);
  });

  it('backs up and restores quote data, and older backups keep what is on the device', async () => {
    const s = makeStore();
    await s.saveQuotePrefs({ interests: ['fitness', 'rest', 'humor'], faiths: [] });
    await s.saveQuoteDay({ date: '2026-12-01', quoteId: 'a', skips: 2 });
    await s.setQuoteFavorite('a', true);
    const backup = await s.exportAll();
    expect(backup.schemaVersion).toBe(13);

    const t = makeStore('new-user');
    const counts = await t.importAll(backup);
    expect(counts).toMatchObject({ quoteDays: 1, quoteFavorites: 1 });
    expect(await t.getQuotePrefs()).toMatchObject({ userId: 'new-user', interests: ['fitness', 'rest', 'humor'] });
    expect(await t.getQuoteDay('2026-12-01')).toMatchObject({ userId: 'new-user', quoteId: 'a', skips: 2 });
    expect(await t.listQuoteFavorites()).toEqual(['a']);

    // A backup from before Daily Quote existed doesn't wipe the quote setup.
    await t.importAll({ app: 'body-by-devin', schemaVersion: 2, data: { dailyLogs: [] } });
    expect(await t.getQuotePrefs()).toBeDefined();
    expect(await t.listQuoteFavorites()).toEqual(['a']);
  });
});

describe('your goals', () => {
  it('has no picks until saved, then remembers them; backups carry them', async () => {
    const s = makeStore();
    expect(await s.getGoalPrefs()).toBeUndefined();
    await s.saveGoalPrefs(['water', 'water', 'sleep']);
    expect(await s.getGoalPrefs()).toMatchObject({ userId: 'local-user', goals: ['water', 'sleep'] });

    const t = makeStore('new-user');
    expect(await t.importAll(await s.exportAll())).toMatchObject({ goals: 2 });
    expect(await t.getGoalPrefs()).toMatchObject({ userId: 'new-user', goals: ['water', 'sleep'] });

    // An older backup without goals keeps the picks already on the device.
    await t.importAll({ app: 'body-by-devin', schemaVersion: 3, data: { dailyLogs: [] } });
    expect((await t.getGoalPrefs())?.goals).toEqual(['water', 'sleep']);
  });
});

describe('water', () => {
  it('saves settings and one record of cups per day', async () => {
    const s = makeStore();
    expect(await s.getWaterSettings()).toBeUndefined();
    await s.saveWaterSettings({ unit: 'ml', cupSize: 250, goalCups: 6 });
    expect(await s.getWaterSettings()).toMatchObject({ userId: 'local-user', unit: 'ml', cupSize: 250, goalCups: 6 });
    await s.saveWaterDay('2026-12-03', [{ at: '2026-12-03T15:00:00.000Z', amountMl: 250 }]);
    const day = await s.saveWaterDay('2026-12-03', [
      { at: '2026-12-03T15:00:00.000Z', amountMl: 250 },
      { at: '2026-12-03T16:00:00.000Z', amountMl: 250 },
    ]);
    expect(day).toMatchObject({ userId: 'local-user', date: '2026-12-03' });
    expect((await s.getWaterDay('2026-12-03'))?.entries).toHaveLength(2);
    await expect(s.saveWaterSettings({ unit: 'oz', cupSize: 0, goalCups: 8 })).rejects.toThrow();
  });

  it('moves old water cups and the old water goal over when the app updates', async () => {
    const name = `test-db-${n++}`;
    const { default: Dexie } = await import('dexie');
    const old = new Dexie(name);
    old.version(5).stores({
      dailyLogs: 'id, userId, &[userId+date], updatedAt',
      settings: 'id, userId',
    });
    await old.table('dailyLogs').bulkPut([
      { id: 'a', userId: 'local-user', date: '2026-12-01', waterCups: 5, createdAt: 'c', updatedAt: '2026-12-01T20:00:00.000Z' },
      { id: 'b', userId: 'local-user', date: '2026-12-02', waterCups: 0, createdAt: 'c', updatedAt: 'u' },
    ]);
    await old.table('settings').put({ id: 'settings:local-user', userId: 'local-user', waterGoalCups: 10 });
    old.close();

    const s = new IndexedDbStore('local-user', name);
    stores.push(s);
    const day = await s.getWaterDay('2026-12-01');
    expect(day?.entries).toHaveLength(5);
    expect(day?.entries[0]).toEqual({ at: '2026-12-01T20:00:00.000Z', amountMl: 8 * 29.5735 });
    expect(await s.getWaterDay('2026-12-02')).toBeUndefined();
    expect(await s.getWaterSettings()).toMatchObject({ unit: 'oz', cupSize: 8, goalCups: 10 });
  });

  it('adds cups logged with the old counter after the first move, never removing any', async () => {
    const name = `test-db-${n++}`;
    const { default: Dexie } = await import('dexie');
    const old = new Dexie(name);
    old.version(6).stores({
      dailyLogs: 'id, userId, &[userId+date], updatedAt',
      settings: 'id, userId',
      waterDays: 'id, userId, [userId+date]',
    });
    const e = { at: 't', amountMl: 236.588 };
    await old.table('dailyLogs').bulkPut([
      { id: 'a', userId: 'local-user', date: '2026-12-03', waterCups: 5, updatedAt: 'later' },
      { id: 'b', userId: 'local-user', date: '2026-12-02', waterCups: 1, updatedAt: 'u' },
      { id: 'c', userId: 'local-user', date: '2026-12-01', waterCups: 2, updatedAt: 'u' },
    ]);
    await old.table('waterDays').bulkPut([
      { id: 'local-user:2026-12-03', userId: 'local-user', date: '2026-12-03', entries: [e, e] },
      { id: 'local-user:2026-12-02', userId: 'local-user', date: '2026-12-02', entries: [e, e, e] },
    ]);
    old.close();

    const s = new IndexedDbStore('local-user', name);
    stores.push(s);
    expect((await s.getWaterDay('2026-12-03'))?.entries).toHaveLength(5);
    expect((await s.getWaterDay('2026-12-02'))?.entries).toHaveLength(3);
    expect((await s.getWaterDay('2026-12-01'))?.entries).toHaveLength(2);
    expect((await s.listWaterDays()).map((d) => d.date)).toEqual(['2026-12-03', '2026-12-02', '2026-12-01']);
  });

  it('backs up water, and older backups get water from the old daily counter', async () => {
    const s = makeStore();
    await s.saveWaterSettings({ unit: 'oz', cupSize: 12, goalCups: 5 });
    await s.saveWaterDay('2026-12-03', [{ at: 't', amountMl: 300 }]);
    const t = makeStore('new-user');
    expect(await t.importAll(await s.exportAll())).toMatchObject({ waterDays: 1 });
    expect(await t.getWaterSettings()).toMatchObject({ userId: 'new-user', cupSize: 12, goalCups: 5 });
    expect(await t.getWaterDay('2026-12-03')).toMatchObject({ userId: 'new-user', entries: [{ at: 't', amountMl: 300 }] });

    const old = {
      app: 'body-by-devin',
      schemaVersion: 4,
      data: { dailyLogs: [{ date: '2026-11-30', waterCups: 3 }], settings: [{ waterGoalCups: 9 }] },
    };
    const u = makeStore();
    expect(await u.importAll(old)).toMatchObject({ waterDays: 1 });
    expect((await u.getWaterDay('2026-11-30'))?.entries).toHaveLength(3);
    expect(await u.getWaterSettings()).toMatchObject({ goalCups: 9, cupSize: 8, unit: 'oz' });
  });
});

describe('saving workouts', () => {
  it('keeps one workout per day per key, and adds new ones without a key', async () => {
    const s = makeStore();
    await s.saveWorkout({ key: 'text', date: '2026-12-03', zones: ['quads'], source: 'text' });
    await s.saveWorkout({ key: 'text', date: '2026-12-03', zones: ['quads', 'core', 'core'], intensity: 'hard', source: 'text' });
    await s.saveWorkout({ date: '2026-12-03', zones: ['chest'], source: 'manual' });
    const list = await s.listWorkouts('2026-12-01');
    expect(list).toHaveLength(2);
    expect(list.find((w) => w.source === 'text')).toMatchObject({ zones: ['quads', 'core'], intensity: 'hard', userId: 'local-user' });
    await expect(s.saveWorkout({ date: '2026-12-03', zones: [], source: 'x' })).rejects.toThrow();
  });
});

describe('other spots and smart entry memory', () => {
  it('saves spot check-ins per day, backs them up, and remembers what Enter read', async () => {
    const s = makeStore();
    await s.saveSpotCheckIn({ date: '2026-12-03', spot: 'knees', fine: false, feel: { pain: 'mild' }, followUps: { kind: 1 }, savedAt: 't' });
    await s.saveSpotCheckIn({ date: '2026-12-03', spot: 'knees', fine: false, feel: { pain: 'bad' }, followUps: {}, savedAt: 't' });
    expect(await s.getSpotCheckIns('2026-12-03')).toMatchObject([{ userId: 'local-user', spot: 'knees', feel: { pain: 'bad' } }]);
    await s.saveDailyLog('2026-12-03', { notes: 'knee hurts', smartRead: { notes: 'knee hurts' } });

    const t = makeStore('new-user');
    expect(await t.importAll(await s.exportAll())).toMatchObject({ spotCheckIns: 1 });
    expect(await t.getSpotCheckIns('2026-12-03')).toMatchObject([{ userId: 'new-user', spot: 'knees' }]);
    expect((await t.getDailyLog('2026-12-03'))?.smartRead).toEqual({ notes: 'knee hurts' });
  });
});

describe('mind', () => {
  it('saves Mind settings and sessions, and backs them up', async () => {
    const a = makeStore();
    expect(await a.getMindPrefs()).toBeUndefined();
    await a.saveMindPrefs({ starterSeen: true, starterKit: ['lx', 'stop', 'lx'] });
    const p = await a.saveMindPrefs({ skillSettings: { lx: { len: 3, pace: 'std', bad: { x: 1 } as never } } });
    expect(p).toMatchObject({ starterSeen: true, starterKit: ['lx', 'stop'], vibrate: true, skillSettings: { lx: { len: 3, pace: 'std' } }, lifeMap: null });
    const lm = await a.saveMindPrefs({
      lifeMap: { values: ['Family', 'Family'], struggles: ['Anxiety'], away: [], toward: [{ text: 'Call mom', source: '' }, { text: 'Call mom', source: 'x' }], setupDone: true, weeks: { '2026-11-30': { move: 'Call mom', done: true, feel: 'smaller' }, bad: { move: 'x', done: true, feel: '' } }, shrink: true, reflections: ['a', 'b', 'c'], dismissed: [] },
    });
    expect(lm.lifeMap).toMatchObject({ values: ['Family'], toward: [{ text: 'Call mom', source: 'Mine' }], weeks: { '2026-11-30': { done: true, feel: 'smaller' } } });
    expect(Object.keys(lm.lifeMap!.weeks)).toEqual(['2026-11-30']);
    expect((await a.saveMindPrefs({ vibrate: false })).lifeMap?.values).toEqual(['Family']);
    const s1 = await a.addMindSession({ date: '2026-12-04', skillId: 'lx', minutes: 3, completed: true, helped: null });
    const s2 = await a.addMindSession({ date: '2026-12-04', skillId: 'da', minutes: 1, completed: true, helped: null, feelings: ['Anxious', 'Anxious', ' '], note: ' text a friend ' });
    expect(s2).toMatchObject({ feelings: ['Anxious'], note: 'text a friend' });
    expect(s1).toMatchObject({ feelings: [], note: '', details: {} });
    const s3 = await a.addMindSession({ date: '2026-12-04', skillId: 'urge', minutes: 4, completed: true, helped: null, details: { urge: 'Smoke or vape', wave: [8, 6, 3], rode: true, bad: { x: 1 } as never } });
    expect(s3.details).toEqual({ urge: 'Smoke or vape', wave: [8, 6, 3], rode: true });
    await a.setMindSessionHelped(s1.id, 'little');
    await a.setMindSessionNote(s1.id, '  after the call  ');
    expect((await a.listMindSessions()).find((x) => x.id === s1.id)?.note).toBe('after the call');
    expect((await a.listMindSessions()).find((x) => x.id === s1.id)).toMatchObject({ skillId: 'lx', helped: 'little', userId: 'local-user' });

    const file = JSON.parse(JSON.stringify(await a.exportAll()));
    const b = makeStore('other-user');
    expect(await b.importAll(file)).toMatchObject({ mindSessions: 3 });
    expect(await b.getMindPrefs()).toMatchObject({ starterKit: ['lx', 'stop'], userId: 'other-user' });

    // A backup from before Mind existed leaves Mind data alone.
    const old = { app: 'body-by-devin', backupVersion: 1, schemaVersion: 10, data: { dailyLogs: [], settings: [] } };
    await b.importAll(old);
    expect(await b.listMindSessions()).toHaveLength(3);
  });
});

describe('journal', () => {
  it('saves, edits, deletes, and backs up journal entries', async () => {
    const a = makeStore();
    await expect(a.saveJournalEntry({ date: '2026-12-04', kind: 'free', prompt: '', text: '   ', mood: '' })).rejects.toThrow();
    const e = await a.saveJournalEntry({ date: '2026-12-04', kind: 'prompt', prompt: 'Who made today easier?', text: 'My sister', mood: 'Good' });
    const edited = await a.saveJournalEntry({ id: e.id, date: '2026-12-04', kind: 'prompt', prompt: e.prompt, text: 'My sister, again', mood: 'Okay' });
    expect(edited).toMatchObject({ id: e.id, createdAt: e.createdAt, text: 'My sister, again', mood: 'Okay' });
    await a.saveJournalEntry({ date: '2026-12-05', kind: 'free', prompt: '', text: 'Second', mood: '' });
    expect(await a.listJournalEntries()).toHaveLength(2);
    const file = JSON.parse(JSON.stringify(await a.exportAll()));
    await a.deleteJournalEntry(e.id);
    expect(await a.listJournalEntries()).toHaveLength(1);
    const b = makeStore('other-user');
    expect(await b.importAll(file)).toMatchObject({ journalEntries: 2 });
  });
});

describe('reminders', () => {
  it('saves reminders, tracks each go, keeps settings, and backs them up', async () => {
    const a = makeStore();
    await expect(
      a.saveReminder({ kind: 'custom', title: '  ', body: '', link: '', schedule: { type: 'daily', time: '07:00', days: [1] }, enabled: true, bugMe: true, source: '' }),
    ).rejects.toThrow();
    const r = await a.saveReminder({
      id: 'local-user:checkin:morning',
      kind: 'checkin', title: 'Morning plan', body: 'Set your focus.', link: '/today',
      schedule: { type: 'daily', time: '06:30', days: [0, 1, 2, 3, 4, 5, 6] }, enabled: true, bugMe: true, source: '',
    });
    expect(r.id).toBe('local-user:checkin:morning');
    await a.setReminderStatus(r.id, '2026-12-05', 'snoozed', '2026-12-05T12:00:00.000Z');
    await a.setReminderStatus(r.id, '2026-12-05', 'done');
    const log = await a.listReminderLog();
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ status: 'done', snoozeUntil: null });
    expect((await a.saveReminderPrefs({ nagEveryMin: 1000 })).nagEveryMin).toBe(120);
    const file = JSON.parse(JSON.stringify(await a.exportAll()));
    await a.deleteReminder(r.id);
    expect(await a.listReminders()).toHaveLength(0);
    expect(await a.listReminderLog()).toHaveLength(0);
    const b = makeStore('other-user');
    expect(await b.importAll(file)).toMatchObject({ reminders: 1 });
    expect((await b.getReminderPrefs())?.nagEveryMin).toBe(120);
  });
});
