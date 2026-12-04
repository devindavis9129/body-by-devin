import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { data, type FoodTag, type MealEntry } from '../../data';
import { normalizeFoodPrefs, normalizeMealEntry } from '../../data/defaults';
import { logMeal, rateMeal, removeMeal, saveMeal, setFoodCardOpen, unsaveMeal } from './data';
import {
  draftProblem,
  freshDraft,
  gramsValue,
  matchSaved,
  mealToAsk,
  mealsToRate,
  nodText,
  rememberMeal,
  slotForHour,
  summary,
  toggleFeel,
  type Draft,
} from './food';

const draft = (d: Partial<Draft>): Draft => ({ ...freshDraft('lunch'), ...d });
const meal = (tags: FoodTag[], extra: Partial<MealEntry> = {}) => ({
  tags,
  portion: 'regular' as const,
  proteinGrams: null,
  feel: null,
  ...extra,
});

describe('food rules', () => {
  it('picks the meal by time of day', () => {
    expect([7, 12, 15, 18, 23, 2].map(slotForHour)).toEqual(['breakfast', 'lunch', 'snack', 'dinner', 'snack', 'snack']);
  });

  it('says what is missing before Log it', () => {
    expect(draftProblem(draft({}))).toBe('Pick what you had, or tap + New.');
    expect(draftProblem(draft({ isNew: true }))).toBe('Type what you had.');
    expect(draftProblem(draft({ meal: 'Protein bar' }))).toBe('Tap at least one thing that was in it.');
    expect(draftProblem(draft({ meal: 'Protein bar', tags: ['protein'], grams: 'lots' }))).toMatch(/1 to 300/);
    expect(draftProblem(draft({ meal: 'Protein bar', tags: ['protein'], grams: '20' }))).toBeNull();
    expect(draftProblem(draft({ meal: 'Chips', tags: ['salty'] }))).toBeNull();
  });

  it('reads protein grams, blank means not tracked', () => {
    expect([gramsValue(''), gramsValue('25'), gramsValue('22.6'), gramsValue('0'), gramsValue('900')]).toEqual([
      null, 25, 23, null, null,
    ]);
  });

  it('keeps Good apart from the other feelings', () => {
    expect(toggleFeel(['bloated'], 'good')).toEqual(['good']);
    expect(toggleFeel(['good'], 'gassy')).toEqual(['gassy']);
    expect(toggleFeel(['bloated'], 'sluggish')).toEqual(['bloated', 'sluggish']);
    expect(toggleFeel(['bloated', 'sluggish'], 'bloated')).toEqual(['sluggish']);
  });

  it('remembers tags and grams for saved meals', () => {
    const saved = [{ name: 'Protein bar', tags: [] as FoodTag[], proteinGrams: null }];
    expect(rememberMeal(saved, { name: 'protein BAR', tags: ['protein', 'sugar'], proteinGrams: 20 }, false)).toEqual([
      { name: 'Protein bar', tags: ['protein', 'sugar'], proteinGrams: 20 },
    ]);
    expect(rememberMeal(saved, { name: 'Wrap', tags: ['protein'], proteinGrams: null }, false)).toBe(saved);
    expect(rememberMeal(saved, { name: '  Wrap ', tags: ['protein'], proteinGrams: null }, true)).toHaveLength(2);
    expect(matchSaved('protein bar', saved)).toBe('Protein bar');
  });

  it('sums up the day', () => {
    expect(summary([])).toBe('Nothing logged yet');
    expect(summary([meal(['protein']), meal(['fried'], { feel: ['bloated'] })])).toBe('2 meals · protein in 1 · 1 felt off');
    expect(summary([meal(['protein'], { proteinGrams: 30, feel: ['good'] })])).toBe('1 meal · 30 g protein');
  });

  it('talks straight after logging', () => {
    expect(nodText([meal(['salty'])], false)).toBe('No protein that time. Get some in next meal.');
    expect(nodText([meal(['fried', 'protein']), meal(['fried'])], false)).toBe('Fried #2 today. Keep an eye on how it sits.');
    expect(nodText([meal(['dairy', 'gluten', 'protein'], { portion: 'big' })], false)).toMatch(/^Big plate with 2 culprits/);
    expect(nodText([meal(['protein'], { proteinGrams: 20 }), meal(['protein'], { proteinGrams: 35 })], true)).toBe(
      'Logged. 55 g protein today. Saved to your meals.',
    );
    expect(nodText([meal(['protein', 'veggies'])], false)).toBe('Protein and veggies. That one counts.');
  });
});

describe('asking how a meal felt', () => {
  const hour = 60 * 60 * 1000;
  const now = Date.parse('2026-12-03T20:00:00Z');
  const m = (id: string, date: string, feel: ['good'] | null, ago: number) => ({
    id,
    date,
    feel,
    createdAt: new Date(now - ago).toISOString(),
  });

  it('waits an hour, then asks about the oldest one first', () => {
    const meals = [m('fresh', '2026-12-03', null, 10 * 60 * 1000), m('lunch', '2026-12-03', null, 3 * hour), m('snack', '2026-12-03', null, 2 * hour)];
    expect(mealToAsk(meals, '2026-12-03', now)?.id).toBe('lunch');
    expect(mealToAsk(meals, '2026-12-03', now, ['lunch'])?.id).toBe('snack');
    expect(mealToAsk(meals, '2026-12-03', now, ['lunch', 'snack'])).toBeNull();
    expect(mealsToRate(meals, '2026-12-03').map((x) => x.id)).toEqual(['lunch', 'snack', 'fresh']);
  });

  it('skips meals already answered and other days', () => {
    expect(mealToAsk([m('a', '2026-12-03', ['good'], 3 * hour), m('b', '2026-12-02', null, 30 * hour)], '2026-12-03', now)).toBeNull();
  });
});

describe('older food data', () => {
  it('turns first-version meals into the new shape', () => {
    const old = normalizeMealEntry(
      { id: 'x', date: '2026-12-03', slot: 'lunch', name: 'Burger', protein: 'some', sat: 'meh' },
      'local-user',
    );
    expect(old).toMatchObject({ tags: ['protein'], portion: 'regular', proteinGrams: null, feel: ['meh'] });
    const nah = normalizeMealEntry({ date: '2026-12-03', slot: 'snack', name: 'Chips', protein: 'nah', sat: null }, 'u');
    expect(nah).toMatchObject({ tags: [], feel: null });
  });

  it('turns plain saved meal names into saved meals', () => {
    const p = normalizeFoodPrefs({ savedMeals: ['Protein bar', 'protein bar', '  ', { name: 'Wrap', tags: ['protein', 'nope'], proteinGrams: 25 }] }, 'u');
    expect(p?.savedMeals).toEqual([
      { name: 'Protein bar', tags: [], proteinGrams: null },
      { name: 'Wrap', tags: ['protein'], proteinGrams: 25 },
    ]);
    expect(p?.open).toBe(false);
  });
});

describe('logging meals', () => {
  const date = '2026-12-03';
  const base = { date, slot: 'lunch' as const, portion: 'regular' as const, proteinGrams: null, feel: null };

  it('saves a meal, rates it later, and removes it', async () => {
    const bar = await logMeal({ ...base, slot: 'snack', name: ' Protein bar ', tags: ['protein', 'sugar'], proteinGrams: 20 });
    expect(bar).toMatchObject({ name: 'Protein bar', feel: null, proteinGrams: 20, userId: 'local-user' });
    await rateMeal(bar.id, ['bloated', 'gassy']);
    expect((await data.listMealEntries())[0].feel).toEqual(['bloated', 'gassy']);
    await rateMeal(bar.id, []);
    expect((await data.listMealEntries())[0].feel).toBeNull();
    await removeMeal(bar.id);
    expect(await data.listMealEntries()).toHaveLength(0);
  });

  it('refuses a meal with no name', async () => {
    await expect(logMeal({ ...base, name: '  ', tags: ['protein'] })).rejects.toThrow();
  });

  it('remembers saved meals, their tags, and whether the card was open', async () => {
    expect(await saveMeal({ name: "Bison burger at Logan's", tags: ['protein', 'gluten'], proteinGrams: null })).toBe(true);
    expect(await saveMeal({ name: "bison burger at logan's", tags: ['protein', 'gluten', 'fried'], proteinGrams: 35 }, false)).toBe(false);
    await saveMeal({ name: 'Protein bar', tags: ['protein'], proteinGrams: 20 });
    await unsaveMeal('Protein bar');
    await setFoodCardOpen(true);
    const prefs = await data.getFoodPrefs();
    expect(prefs?.savedMeals).toEqual([{ name: "Bison burger at Logan's", tags: ['protein', 'gluten', 'fried'], proteinGrams: 35 }]);
    expect(prefs?.open).toBe(true);
  });

  it('backs up meals and saved meals, and keeps them for older backups', async () => {
    await logMeal({ ...base, name: "Bison burger at Logan's", tags: ['protein', 'gluten'], portion: 'big', feel: ['bloated'] });
    const backup = await data.exportAll();
    expect(backup.data.mealEntries).toHaveLength(1);
    const counts = await data.importAll(JSON.parse(JSON.stringify(backup)));
    expect(counts.mealEntries).toBe(1);
    expect((await data.listMealEntries())[0]).toMatchObject({ portion: 'big', feel: ['bloated'] });

    const old = JSON.parse(JSON.stringify(backup));
    delete old.data.mealEntries;
    delete old.data.foodPrefs;
    old.schemaVersion = 7;
    expect((await data.importAll(old)).mealEntries).toBe(0);
    expect(await data.listMealEntries()).toHaveLength(1);
  });
});
