import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { data } from '../../data';
import { logMeal, rateMeal, removeMeal, saveMeal, unsaveMeal } from './data';
import {
  draftProblem,
  freshDraft,
  matchSaved,
  mealToAsk,
  mealsToRate,
  nextSat,
  nodText,
  slotForHour,
  tally,
  withSavedMeal,
  type Draft,
} from './food';

const draft = (d: Partial<Draft>): Draft => ({ ...freshDraft('lunch'), ...d });

describe('food rules', () => {
  it('picks the meal by time of day', () => {
    expect(slotForHour(7)).toBe('breakfast');
    expect(slotForHour(12)).toBe('lunch');
    expect(slotForHour(15)).toBe('snack');
    expect(slotForHour(18)).toBe('dinner');
    expect(slotForHour(23)).toBe('snack');
    expect(slotForHour(2)).toBe('snack');
  });

  it('says what is missing before Log it', () => {
    expect(draftProblem(draft({}))).toBe('Pick what you had, or tap + New.');
    expect(draftProblem(draft({ isNew: true }))).toBe('Type what you had.');
    expect(draftProblem(draft({ meal: 'Protein bar' }))).toBe('Was there protein in it?');
    expect(draftProblem(draft({ meal: 'Protein bar', protein: 'nah' }))).toBeNull();
    expect(draftProblem(draft({ isNew: true, newText: 'Wrap', protein: 'yes' }))).toBeNull();
  });

  it('saves meals once, matching any capitalization', () => {
    expect(withSavedMeal(['Protein bar'], ' protein  BAR ')).toEqual(['Protein bar']);
    expect(withSavedMeal([], '  Bison  burger ')).toEqual(['Bison burger']);
    expect(matchSaved('protein bar', ['Protein bar'])).toBe('Protein bar');
    expect(matchSaved(' Turkey   wrap ', [])).toBe('Turkey wrap');
  });

  it('counts some protein as protein, and talks without judgment', () => {
    const meals = [{ protein: 'yes' as const }, { protein: 'some' as const }, { protein: 'nah' as const }];
    expect(tally(meals)).toBe('Protein in 2 of 3');
    expect(tally([])).toBe('');
    expect(nodText(meals, false)).toBe('Logged. No stress, next meal is a fresh shot.');
    expect(nodText(meals.slice(0, 2), true)).toMatch(/Protein in 2 of 2 today\. Saved to your meals\.$/);
  });

  it('steps the sit tag around and lists meals still waiting on it', () => {
    expect([nextSat(null), nextSat('good'), nextSat('meh'), nextSat('bloated')]).toEqual(['good', 'meh', 'bloated', null]);
    const m = (date: string, sat: 'good' | null, createdAt: string) => ({ date, sat, createdAt });
    const list = [m('2026-12-03', null, 'b'), m('2026-12-03', 'good', 'a'), m('2026-12-03', null, 'a'), m('2026-12-02', null, 'a')];
    expect(mealsToRate(list, '2026-12-03').map((x) => x.createdAt)).toEqual(['a', 'b']);
  });
});

describe('logging meals', () => {
  const date = '2026-12-03';

  it('saves a meal, rates it later, and removes it', async () => {
    const bar = await logMeal({ date, slot: 'snack', name: ' Protein bar ', protein: 'yes', sat: null });
    expect(bar).toMatchObject({ name: 'Protein bar', sat: null, userId: 'local-user' });
    await rateMeal(bar.id, 'good');
    expect((await data.listMealEntries())[0].sat).toBe('good');
    await removeMeal(bar.id);
    expect(await data.listMealEntries()).toHaveLength(0);
  });

  it('refuses a meal with no name', async () => {
    await expect(logMeal({ date, slot: 'lunch', name: '  ', protein: 'yes', sat: null })).rejects.toThrow();
  });

  it('remembers saved meals and can take one back off', async () => {
    expect(await saveMeal("Bison burger at Logan's")).toBe(true);
    expect(await saveMeal("bison burger at logan's")).toBe(false);
    await saveMeal('Protein bar');
    await unsaveMeal('Protein bar');
    expect((await data.getFoodPrefs())?.savedMeals).toEqual(["Bison burger at Logan's"]);
  });

  it('backs up meals and saved meals, and keeps them for older backups', async () => {
    await logMeal({ date, slot: 'lunch', name: "Bison burger at Logan's", protein: 'yes', sat: 'bloated' });
    const backup = await data.exportAll();
    expect(backup.data.mealEntries).toHaveLength(1);
    expect(backup.data.foodPrefs[0].savedMeals).toEqual(["Bison burger at Logan's"]);
    const counts = await data.importAll(JSON.parse(JSON.stringify(backup)));
    expect(counts.mealEntries).toBe(1);
    expect((await data.listMealEntries())[0]).toMatchObject({ slot: 'lunch', sat: 'bloated' });

    // A backup from before the Food card leaves the meals on the device alone.
    const old = JSON.parse(JSON.stringify(backup));
    delete old.data.mealEntries;
    delete old.data.foodPrefs;
    old.schemaVersion = 7;
    expect((await data.importAll(old)).mealEntries).toBe(0);
    expect(await data.listMealEntries()).toHaveLength(1);
  });
});

describe('asking how a meal sat', () => {
  const hour = 60 * 60 * 1000;
  const at = (ms: number) => new Date(ms).toISOString();
  const now = Date.parse('2026-12-03T20:00:00Z');
  const meal = (id: string, date: string, sat: 'good' | null, ago: number) => ({ id, date, sat, createdAt: at(now - ago) });

  it('waits an hour, then asks about the oldest one first', () => {
    const meals = [meal('fresh', '2026-12-03', null, 10 * 60 * 1000), meal('lunch', '2026-12-03', null, 3 * hour), meal('snack', '2026-12-03', null, 2 * hour)];
    expect(mealToAsk(meals, '2026-12-03', now)?.id).toBe('lunch');
    expect(mealToAsk(meals, '2026-12-03', now, ['lunch'])?.id).toBe('snack');
    expect(mealToAsk(meals, '2026-12-03', now, ['lunch', 'snack'])).toBeNull();
  });

  it('skips meals already answered and other days', () => {
    expect(mealToAsk([meal('a', '2026-12-03', 'good', 3 * hour), meal('b', '2026-12-02', null, 30 * hour)], '2026-12-03', now)).toBeNull();
  });
});
