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
    expect(await b.importAll(file)).toEqual({ dailyLogs: 1 });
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
    expect(Object.keys((await s.exportAll()).data)).toEqual(['dailyLogs', 'settings']);
    await s.clearCache('wger');
    expect(await s.getCached('a')).toBeUndefined();
    expect(await s.getCached('b')).toBeDefined();
  });
});
