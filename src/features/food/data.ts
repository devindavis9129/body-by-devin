// Food: connects the Today card (and later the Food tab) to the shared data layer.
import { data, type MealEntry, type MealSat } from '../../data';
import { withSavedMeal } from './food';

let queue: Promise<unknown> = Promise.resolve();
/** Run saves one at a time so fast taps never step on each other. */
function inOrder<T>(job: () => Promise<T>): Promise<T> {
  const run = queue.then(job);
  queue = run.catch(() => {});
  return run;
}

export type NewMeal = Pick<MealEntry, 'date' | 'slot' | 'name' | 'protein' | 'sat'>;

/** Log one meal. The Today card uses this, and the Food tab can too. */
export function logMeal(meal: NewMeal): Promise<MealEntry> {
  return inOrder(() => data.addMealEntry(meal));
}

export function removeMeal(id: string): Promise<void> {
  return inOrder(() => data.deleteMealEntry(id));
}

/** Answer (or clear) "How'd it sit?" for a logged meal. Check-ins use this too. */
export function rateMeal(id: string, sat: MealSat | null): Promise<void> {
  return inOrder(() => data.setMealSat(id, sat));
}

/** Save a meal for one-tap logging. Returns true if it was new. */
export function saveMeal(name: string): Promise<boolean> {
  return inOrder(async () => {
    const current = (await data.getFoodPrefs())?.savedMeals ?? [];
    const next = withSavedMeal(current, name);
    if (next === current) return false;
    await data.saveFoodPrefs({ savedMeals: next });
    return true;
  });
}

/** Take a meal back off the saved list (used by Undo, and later the Food tab). */
export function unsaveMeal(name: string): Promise<void> {
  return inOrder(async () => {
    const current = (await data.getFoodPrefs())?.savedMeals ?? [];
    const next = current.filter((m) => m !== name);
    if (next.length !== current.length) await data.saveFoodPrefs({ savedMeals: next });
  });
}
