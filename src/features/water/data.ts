// Water: connects the feature to the app's shared data layer.
// Screens use these, never IndexedDB directly.
import { data } from '../../data';
import { defaultWaterSettings, type WaterSettings, type WaterStore } from './water';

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
