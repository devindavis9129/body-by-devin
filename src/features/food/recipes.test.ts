import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { data } from '../../data';
import { saveMeal, setAvoid, updateSavedMeal } from './data';
import { RECIPES, filterRecipes, findRecipe, recipeMeta } from './recipes';
import { roughTags } from '../trends/foodPatterns';

describe('recipes', () => {
  it('has 19 recipes, at least 3 per meal, with unique ids and the NIH credit info', () => {
    expect(RECIPES).toHaveLength(19);
    for (const slot of ['breakfast', 'lunch', 'dinner', 'snack'] as const) {
      expect(RECIPES.filter((r) => r.slot === slot).length).toBeGreaterThanOrEqual(3);
    }
    expect(new Set(RECIPES.map((r) => r.id)).size).toBe(19);
    for (const r of RECIPES) {
      expect(r.tags.length).toBeGreaterThan(0);
      expect(r.ingredients.length).toBeGreaterThan(0);
      expect(r.steps.length).toBeGreaterThan(0);
      // NIH recipes keep their cookbook and link; basics have neither.
      expect(!!r.cookbook).toBe(!!r.url);
      if (r.url) expect(r.url).toMatch(/^https:\/\/www\.nhlbi\.nih\.gov\//);
    }
  });

  it('filters by meal and skips culprits', () => {
    expect(filterRecipes(RECIPES, 'breakfast', []).every((r) => r.slot === 'breakfast')).toBe(true);
    const noDairy = filterRecipes(RECIPES, 'all', ['dairy']);
    expect(noDairy.some((r) => r.tags.includes('dairy'))).toBe(false);
    expect(noDairy.map((r) => r.id)).toContain('chicken-creole');
  });

  it('describes time and type', () => {
    expect(recipeMeta(findRecipe('chicken-creole')!)).toBe('Quick · 35 min');
    expect(recipeMeta(findRecipe('lentil-soup')!)).toBe('Batch · 1 hr 45 min, makes 11');
  });
});

describe('saved meals and skip list', () => {
  it('renames and retags a saved meal, and refuses duplicates', async () => {
    await saveMeal({ name: 'Protein bar', tags: ['protein'], proteinGrams: 20 });
    await saveMeal({ name: 'Wrap', tags: [], proteinGrams: null });
    expect(await updateSavedMeal('Wrap', { name: 'protein BAR', tags: [], proteinGrams: null })).toMatch(/already/);
    expect(await updateSavedMeal('Wrap', { name: 'Turkey wrap', tags: ['protein', 'gluten'], proteinGrams: 25 })).toBeNull();
    expect((await data.getFoodPrefs())?.savedMeals[1]).toEqual({ name: 'Turkey wrap', tags: ['protein', 'gluten'], proteinGrams: 25 });
  });

  it('remembers what to skip', async () => {
    await setAvoid(['dairy', 'fried']);
    expect((await data.getFoodPrefs())?.avoid).toEqual(['dairy', 'fried']);
  });

  it('pulls rough tags from Trends', () => {
    const m = (tags: ('dairy' | 'protein')[], feel: ['bloated'] | ['good']) => ({ date: '2026-12-04', tags, portion: 'regular' as const, proteinGrams: null, feel });
    const meals = [m(['dairy'], ['bloated']), m(['dairy', 'protein'], ['bloated']), m(['dairy'], ['bloated']), m(['protein'], ['good'])];
    expect(roughTags(meals, '2026-12-04')).toEqual(['dairy']);
  });
});
