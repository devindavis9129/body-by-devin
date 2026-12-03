// Daily Quote feature: the card that sits under the body map.
// Shows today's quote, a heart to save it, and "New one" to swap it.
// Saving goes through a QuoteStore that the app's data layer provides.

import { useEffect, useState } from "react";
import { QUOTES, type Quote } from "./quotes";
import { pickQuote } from "./pickQuote";
import type { QuotePrefs } from "./interests";
import "./QuoteCard.css";

export interface QuoteDayRecord {
  userId: string;
  date: string; // YYYY-MM-DD
  quoteId: string;
  skips: number;
}

// The data layer implements this (IndexedDB now, cloud later).
export interface QuoteStore {
  getDay(date: string): Promise<QuoteDayRecord | undefined>;
  saveDay(record: QuoteDayRecord): Promise<void>;
  recentQuoteIds(limit: number): Promise<string[]>;
  getFavorites(): Promise<string[]>;
  setFavorite(quoteId: string, on: boolean): Promise<void>;
}

interface Props {
  prefs: QuotePrefs;
  today: string; // YYYY-MM-DD in the user's time zone
  store: QuoteStore;
}

const byId = (id: string) => QUOTES.find((q) => q.id === id);

export function QuoteCard({ prefs, today, store }: Props) {
  const [day, setDay] = useState<QuoteDayRecord>();
  const [favorites, setFavorites] = useState<string[]>([]);

  useEffect(() => {
    let live = true;
    (async () => {
      setFavorites(await store.getFavorites());
      const saved = await store.getDay(today);
      if (saved && byId(saved.quoteId)) {
        if (live) setDay(saved);
        return;
      }
      const recent = await store.recentQuoteIds(60);
      const q = pickQuote(prefs, today, { recent });
      if (!q) return;
      const rec = { userId: prefs.userId, date: today, quoteId: q.id, skips: 0 };
      await store.saveDay(rec);
      if (live) setDay(rec);
    })();
    return () => { live = false; };
  }, [prefs, today, store]);

  if (!day) return null;
  const quote = byId(day.quoteId) as Quote;
  const saved = favorites.includes(quote.id);

  const newOne = async () => {
    const recent = [...(await store.recentQuoteIds(60)), quote.id];
    const skips = day.skips + 1;
    const q = pickQuote(prefs, today, { recent, skips });
    if (!q) return;
    const rec = { ...day, quoteId: q.id, skips };
    await store.saveDay(rec);
    setDay(rec);
  };

  const toggleSave = async () => {
    await store.setFavorite(quote.id, !saved);
    setFavorites((f) => (saved ? f.filter((x) => x !== quote.id) : [...f, quote.id]));
  };

  const credit = [quote.author, quote.source].filter(Boolean).join(" · ");

  return (
    <section className="qc" aria-label="Today's quote">
      <p className="qc-label">Today's quote</p>
      <blockquote className="qc-text">{quote.text}</blockquote>
      {credit && <p className="qc-credit">{credit}</p>}
      <div className="qc-actions">
        <button type="button" className={`qc-btn${saved ? " on" : ""}`} aria-pressed={saved} onClick={toggleSave}>
          {saved ? "♥ Saved" : "♡ Save"}
        </button>
        <button type="button" className="qc-btn" onClick={newOne}>↻ New one</button>
      </div>
    </section>
  );
}
