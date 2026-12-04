import { describe, expect, it } from 'vitest';
import { emptyDailyLogFields, type DailyLogFields } from '../../data';
import { addFeelUpdate, bloatFrom, feelItemsOrDefault, firstLog, fromOldSlider, latest, pickScore, setBloat, toggleGutTag } from './feel';
import { chipColor, DEFAULT_FEEL_ITEMS, feelItem } from './items';

const base = (): DailyLogFields => emptyDailyLogFields();
const apply = (f: DailyLogFields, p: Partial<DailyLogFields> | null) => ({ ...f, ...(p ?? {}) });

describe('How I feel', () => {
  it('uses the defaults until items are picked', () => {
    expect(feelItemsOrDefault(null)).toEqual(DEFAULT_FEEL_ITEMS);
    expect(feelItemsOrDefault([])).toEqual([]);
  });

  it('saves a score and keeps mood in step', () => {
    const f = apply(base(), pickScore(base(), 'mood', 4));
    expect(f.feel.mood).toBe(4);
    expect(f.mood).toBe(4);
  });

  it('tapping the same chip clears it, and clearing Gut clears its tags', () => {
    let f = apply(base(), pickScore(base(), 'gut', 3));
    f = apply(f, toggleGutTag(f, 'bloated'));
    expect(f.bloat).toBe(3);
    f = apply(f, pickScore(f, 'gut', 3));
    expect(f.feel.gut).toBeUndefined();
    expect(f.gutTags).toEqual([]);
    expect(f.bloat).toBeNull();
  });

  it('counts gut as bloat only when tagged Bloated', () => {
    expect(bloatFrom({ gut: 4 }, ['gassy'])).toBe(1);
    expect(bloatFrom({ gut: 4 }, ['bloated'])).toBe(4);
    expect(bloatFrom({}, ['bloated'])).toBeNull();
  });

  it('reads older logs that only have mood, stiffness and bloat', () => {
    const old = { ...base(), mood: 2 as const, stiffness: 3 as const, bloat: 4 as const };
    expect(firstLog(old)).toEqual({ scores: { mood: 2, stiffness: 3, gut: 4 }, gutTags: ['bloated'] });
  });

  it('updates sit on top of the first log without changing it', () => {
    let f = apply(base(), pickScore(base(), 'stress', 2));
    f = apply(f, addFeelUpdate(f, { scores: { stress: 4 }, gutTags: [], note: ' long meeting ' }, '2026-12-03T20:00:00Z'));
    expect(f.feel.stress).toBe(2);
    expect(f.feelUpdates).toEqual([{ at: '2026-12-03T20:00:00Z', scores: { stress: 4 }, note: 'long meeting' }]);
    expect(latest(f).scores.stress).toBe(4);
  });

  it('a gut update changes the bloat number for other features', () => {
    let f = apply(base(), setBloat(base(), 4));
    expect(f.bloat).toBe(4);
    f = apply(f, addFeelUpdate(f, { scores: { gut: 1 }, gutTags: [], note: '' }));
    expect(f.bloat).toBe(1);
  });

  it('an empty update adds nothing', () => {
    expect(addFeelUpdate(base(), { scores: {}, gutTags: [], note: '  ' })).toBeNull();
  });

  it('the older sliders keep the card scores in step', () => {
    let f = apply(base(), pickScore(base(), 'mood', 5));
    f = apply(f, fromOldSlider(f, 'mood', 2));
    expect(firstLog(f).scores.mood).toBe(2);
    f = apply(f, fromOldSlider(f, 'bloat', null));
    expect(f.feel.gut).toBeUndefined();
  });

  it('chip colors run good = teal for both directions', () => {
    expect(chipColor(feelItem('mood'), 5)).toBe(chipColor(feelItem('stress'), 1));
  });
});
