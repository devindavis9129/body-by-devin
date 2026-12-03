// Daily Quote: connects the feature to the app's shared data layer.
// Screens use these, never IndexedDB directly.
import { useMemo } from 'react';
import { data, useQuotePrefs, type QuotePrefsRecord } from '../../data';
import { FAITHS, INTERESTS, type FaithId, type InterestId, type QuotePrefs } from './interests';
import type { QuoteStore } from './QuoteCard';

const INTEREST_IDS = new Set<string>(INTERESTS.map((i) => i.id));
const FAITH_IDS = new Set<string>(FAITHS.map((f) => f.id));

/** Turn the stored record into the shape the quote components expect. */
export function toQuotePrefs(record: QuotePrefsRecord): QuotePrefs {
  return {
    userId: record.userId,
    // Drop any ids a future version of the quote list no longer has.
    interests: record.interests.filter((id): id is InterestId => INTEREST_IDS.has(id)),
    faiths: record.faiths.filter((id): id is FaithId => FAITH_IDS.has(id)),
    rotation: 'even',
    updatedAt: record.updatedAt,
  };
}

/**
 * This person's quote prefs. undefined while loading, null if they haven't
 * picked yet. The object only changes when the prefs are saved again, so
 * QuoteCard doesn't redo its work on every render.
 */
export function useDailyQuotePrefs(): QuotePrefs | null | undefined {
  const record = useQuotePrefs();
  return useMemo(() => (record ? toQuotePrefs(record) : record), [record]);
}

/** Save picks from the InterestPicker. */
export function saveQuoteInterests(interests: InterestId[], faiths: FaithId[]) {
  return data.saveQuotePrefs({ interests, faiths: interests.includes('faith') ? faiths : [] });
}

/** The QuoteStore that QuoteCard needs, backed by the data layer. */
export const quoteStore: QuoteStore = {
  async getDay(date) {
    const day = await data.getQuoteDay(date);
    return day && { userId: day.userId, date: day.date, quoteId: day.quoteId, skips: day.skips };
  },
  async saveDay(record) {
    await data.saveQuoteDay({ date: record.date, quoteId: record.quoteId, skips: record.skips });
  },
  recentQuoteIds: (limit) => data.recentQuoteIds(limit),
  getFavorites: () => data.listQuoteFavorites(),
  setFavorite: (quoteId, on) => data.setQuoteFavorite(quoteId, on),
};
