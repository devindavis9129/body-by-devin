// Daily Quote feature: picks the quote for a given day.
// Pure logic, no saving. Same inputs always give the same quote,
// so the quote stays put all day.

import { QUOTES, type Quote } from "./quotes";
import type { QuotePrefs } from "./interests";

// Quotes this user can get, based on their interests and faith picks.
export function eligibleQuotes(prefs: QuotePrefs): Quote[] {
  const allFaiths = prefs.faiths.includes("everything");
  return QUOTES.filter((q) => {
    if (!q.interests.some((i) => prefs.interests.includes(i))) return false;
    if (q.faith && !allFaiths && !prefs.faiths.includes(q.faith)) return false;
    return true;
  });
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

interface PickOptions {
  recent: string[]; // quote ids shown lately, so we don't repeat
  skips?: number;   // how many times "New one" was tapped today
}

// Even rotation: each day (and each "New one") moves to the next interest.
export function pickQuote(prefs: QuotePrefs, date: string, { recent, skips = 0 }: PickOptions): Quote | null {
  const pool = eligibleQuotes(prefs);
  if (pool.length === 0) return null;

  const interests = prefs.interests.filter((i) => pool.some((q) => q.interests.includes(i)));
  const dayNumber = Math.floor(Date.parse(date) / 86_400_000);
  const interest = interests[(dayNumber + skips) % interests.length];

  const bucket = pool.filter((q) => q.interests.includes(interest));
  const fresh = bucket.filter((q) => !recent.includes(q.id));
  const choices = fresh.length > 0 ? fresh : bucket;

  return choices[hash(`${prefs.userId}|${date}|${skips}`) % choices.length];
}
