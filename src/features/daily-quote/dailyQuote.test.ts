import { describe, expect, it } from 'vitest';
import { pickQuote } from './pickQuote';
import { toQuotePrefs } from './data';
import { QUOTES } from './quotes';
import type { QuotePrefs } from './interests';

const prefs: QuotePrefs = {
  userId: 'local-user',
  interests: ['fitness', 'rest', 'humor'],
  faiths: [],
  rotation: 'even',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

describe('daily quote', () => {
  it('gives the same quote for the same day', () => {
    const a = pickQuote(prefs, '2026-12-03', { recent: [] });
    const b = pickQuote(prefs, '2026-12-03', { recent: [] });
    expect(a).not.toBeNull();
    expect(a?.id).toBe(b?.id);
  });

  it('gives a different quote after "New one"', () => {
    const first = pickQuote(prefs, '2026-12-03', { recent: [] });
    const next = pickQuote(prefs, '2026-12-03', { recent: [first!.id], skips: 1 });
    expect(next?.id).not.toBe(first?.id);
  });

  it('never shows faith quotes to someone who did not pick faith', () => {
    for (let d = 1; d <= 28; d++) {
      const q = pickQuote(prefs, `2026-12-${String(d).padStart(2, '0')}`, { recent: [] });
      expect(q?.faith).toBeUndefined();
    }
  });

  it('drops unknown ids from saved prefs', () => {
    const p = toQuotePrefs({
      id: 'x',
      userId: 'u',
      createdAt: '',
      updatedAt: 't',
      rotation: 'even',
      interests: ['fitness', 'not-a-thing'],
      faiths: ['bogus', 'sikh'],
    });
    expect(p).toMatchObject({ userId: 'u', interests: ['fitness'], faiths: ['sikh'] });
  });

  it('has unique quote ids and no em dashes', () => {
    expect(new Set(QUOTES.map((q) => q.id)).size).toBe(QUOTES.length);
    const dash = String.fromCharCode(0x2014);
    expect(QUOTES.filter((q) => q.text.includes(dash))).toEqual([]);
  });
});
