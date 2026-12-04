// Food: connects the Today card (and later the Food tab) to the shared data layer.
import { data, type FoodTag, type MealEntry, type MealFeel, type NewMealEntry, type SavedMeal } from '../../data';
import { rememberMeal } from './food';

let queue: Promise<unknown> = Promise.resolve();
/** Run saves one at a time so fast taps never step on each other. */
function inOrder<T>(job: () => Promise<T>): Promise<T> {
  const run = queue.then(job);
  queue = run.catch(() => {});
  return run;
}

export type NewMeal = NewMealEntry;

/** Log one meal. The Today card uses this, and the Food tab can too. */
export function logMeal(meal: NewMeal): Promise<MealEntry> {
  return inOrder(() => data.addMealEntry(meal));
}

export function removeMeal(id: string): Promise<void> {
  return inOrder(() => data.deleteMealEntry(id));
}

/** Answer (or clear) "How'd it feel?" for a logged meal. Check-ins use this too. */
export function rateMeal(id: string, feel: MealFeel[] | null): Promise<void> {
  return inOrder(() => data.setMealFeel(id, feel && feel.length ? feel : null));
}

/**
 * Remember a meal's tags and grams. A meal that isn't saved yet is added only
 * when addIfNew is true. Returns true if it was newly added.
 */
export function saveMeal(meal: SavedMeal, addIfNew = true): Promise<boolean> {
  return inOrder(async () => {
    const current = (await data.getFoodPrefs())?.savedMeals ?? [];
    const next = rememberMeal(current, meal, addIfNew);
    if (next === current) return false;
    await data.saveFoodPrefs({ savedMeals: next });
    return next.length > current.length;
  });
}

/** Take a meal back off the saved list (Edit, Undo, and later the Food tab). */
export function unsaveMeal(name: string): Promise<void> {
  return inOrder(async () => {
    const current = (await data.getFoodPrefs())?.savedMeals ?? [];
    const next = current.filter((m) => m.name !== name);
    if (next.length !== current.length) await data.saveFoodPrefs({ savedMeals: next });
  });
}

/** Remember whether the Food card was left open. */
export function setFoodCardOpen(open: boolean): Promise<void> {
  return inOrder(async () => {
    await data.saveFoodPrefs({ open });
  });
}

/**
 * Change a saved meal (name, tags, grams). Renaming doesn't touch meals
 * already logged. Returns an error message, or null when saved.
 */
export function updateSavedMeal(oldName: string, meal: SavedMeal): Promise<string | null> {
  return inOrder(async () => {
    const name = meal.name.trim().replace(/\s+/g, ' ');
    if (!name) return 'Give it a name.';
    const current = (await data.getFoodPrefs())?.savedMeals ?? [];
    const clash = current.some((m) => m.name !== oldName && m.name.toLowerCase() === name.toLowerCase());
    if (clash) return 'You already have a saved meal with that name.';
    await data.saveFoodPrefs({
      savedMeals: current.map((m) => (m.name === oldName ? { name, tags: meal.tags, proteinGrams: meal.proteinGrams } : m)),
    });
    return null;
  });
}

/** Set which tags the recipe list skips. */
export function setAvoid(avoid: FoodTag[]): Promise<void> {
  return inOrder(async () => {
    await data.saveFoodPrefs({ avoid });
  });
}
