# Body By Devin: Daily Quote (v1, Dec 2026)

Sits under the body map. One positive quote per day, the same all day.

## Decisions
- Built-in library only (no outside quote APIs). Works offline, free, on-tone.
- Setup happens before the app opens. Step 1: pick interests (min 3, editable in Settings). Step 2, only if Faith is picked: pick traditions (min 1). Quotes are tagged and only pulled from picks.
- Interests: Fitness, Recovery, Mental health, Hustle, Hip hop, Wholesome, Stoic / philosophy, Rest & self-kindness, Body respect, Humor, Faith / spiritual.
- Faith traditions: Christian, Jewish, Muslim, Hindu, Buddhist, Sikh, Taoist, Spiritual not religious, A little of everything. Indigenous spirituality flagged for later (only with community permission and approved sources).
- Rotation: even across picked interests (each day and each "New one" moves to the next interest), avoiding the last ~60 quotes shown. Hearts can tilt it later.
- Original app-written lines show with no author credit.
- Hip hop: no song lyrics or artist quotes, original lines only.
- Hustle: drive and small wins; no "no days off" or "sleep when you're dead".
- Recovery: non-shaming, never assumes the user is in recovery.
- Real quotes: public domain only, each checked word for word against the named translation.

## Faith sources (verified Dec 2026)
- Christian: KJV. Jewish: JPS 1917. Muslim: Pickthall 1930 (US public domain as of Jan 2026). Hindu: Besant Bhagavad Gita. Buddhist: Muller Dhammapada. Sikh: Macauliffe 1909 (criticized by Sikh scholars; get a Sikh reviewer before expanding). Taoist: Legge 1891. Spiritual: Gibran The Prophet (1923), Emerson.
- Before public launch: someone from each tradition reviews their section.

## Built
- Setup screens: midnight blue (#191970), white text, selected cards gold (#F4C430) with midnight text.
- Quote card: midnight blue card, gold "Today's quote" label, quote, credit line (author · source), "Save" heart and "New one" buttons.
- Files (daily-quote/): interests.ts, quotes.ts (137 quotes: 110 interest + 27 faith), pickQuote.ts, QuoteCard.tsx/.css, InterestPicker.tsx/.css. Type-checked.
- Data layer hookup pending: implement QuoteStore (getDay, saveDay, recentQuoteIds, getFavorites, setFavorite) and save QuotePrefs {userId, interests, faiths, rotation, updatedAt}. Records: QuoteDayRecord {userId, date, quoteId, skips}.

## Next
- Hook into the Foundation app (setup before first launch, card under body map).
- Grow the library (more per interest and per tradition so repeats are rare).
- Saved-quotes list (hearts) somewhere in the app.
