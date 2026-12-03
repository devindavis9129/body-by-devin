// Water: connects the feature to the app's shared data layer.
// Screens use these, never IndexedDB directly.
import { data } from '../../data';
import {
  addCup,
  defaultWaterSettings,
  emptyDay,
  type WaterDayRecord,
  type WaterSettings,
  type WaterStore,
} from './water';

const isMe = (userId: string) => userId === data.getUserId();

/**
 * The WaterStore that water.ts expects, backed by the data layer.
 * The data layer already knows who the current user is, so the userId
 * passed in is only checked, never used to read someone else's data.
 */
export const waterStore: WaterStore = {
  async getSettings(userId) {
    if (!isMe(userId)) return null;
    const s = await data.getWaterSettings();
    return s ? { userId: s.userId, unit: s.unit, cupSize: s.cupSize, goalCups: s.goalCups, updatedAt: s.updatedAt } : null;
  },
  async saveSettings(settings) {
    if (!isMe(settings.userId)) throw new Error('Can only save water settings for the current user.');
    await data.saveWaterSettings(settings);
  },
  async getDay(userId, date) {
    if (!isMe(userId)) return null;
    const d = await data.getWaterDay(date);
    return d ? { userId: d.userId, date: d.date, entries: d.entries } : null;
  },
  async saveDay(record) {
    if (!isMe(record.userId)) throw new Error('Can only save water for the current user.');
    await data.saveWaterDay(record.date, record.entries);
  },
};

/**
 * For the Water goal's onEnable: save the 8 x 8 oz defaults, but only if
 * there are no settings yet, so turning the goal back on (or settings
 * carried over from the old water goal) are never overwritten.
 */
export async function ensureWaterSettings(userId: string): Promise<WaterSettings> {
  const existing = await waterStore.getSettings(userId);
  if (existing) return existing;
  const defaults = defaultWaterSettings(userId);
  await waterStore.saveSettings(defaults);
  return defaults;
}

let queue: Promise<unknown> = Promise.resolve();

/**
 * Log one cup for a day. Taps are handled one at a time and each reads
 * the latest saved day first, so fast double taps never lose a cup.
 */
export function addOneCup(settings: WaterSettings, date: string): Promise<void> {
  return inLine(settings.userId, date, (day) => addCup(day, settings));
}

/** Log an amount that isn't a whole cup (e.g. a 16.9 oz bottle), in line with +1 taps. */
export function addWaterMl(userId: string, date: string, amountMl: number): Promise<void> {
  return inLine(userId, date, (day) => ({
    ...day,
    entries: [...day.entries, { at: new Date().toISOString(), amountMl }],
  }));
}

function inLine(userId: string, date: string, change: (day: WaterDayRecord) => WaterDayRecord): Promise<void> {
  const run = queue.then(async () => {
    const day = (await waterStore.getDay(userId, date)) ?? emptyDay(userId, date);
    await waterStore.saveDay(change(day));
  });
  queue = run.catch(() => {});
  return run;
}
