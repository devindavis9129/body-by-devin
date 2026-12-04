// Food: plain rules for the Today card (no storage, easy to test).
import type { MealEntry, MealSat, MealSlot, ProteinLevel } from '../../data';

export const SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export const SLOT_LABELS: Record<MealSlot, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snack',
};

export const PROTEIN_LABELS: Record<ProteinLevel, string> = { yes: 'Yes', some: 'Some', nah: 'Nah' };

export const SAT_LABELS: Record<MealSat, string> = { good: 'Good', meh: 'Meh', bloated: 'Bloated' };

/** What the tag on a logged meal says. */
export function satTag(sat: MealSat | null): string {
  if (sat === 'good') return 'Sat good';
  if (sat === 'meh') return 'Sat meh';
  if (sat === 'bloated') return 'Bloated';
  return "How'd it sit?";
}

/** Tapping a meal's tag steps through: not yet, good, meh, bloated, then back. */
export function nextSat(sat: MealSat | null): MealSat | null {
  const order: (MealSat | null)[] = [null, 'good', 'meh', 'bloated'];
  return order[(order.indexOf(sat) + 1) % order.length];
}

/** The meal picked when the card opens, by time of day. */
export function slotForHour(hour: number): MealSlot {
  if (hour >= 4 && hour < 11) return 'breakfast';
  if (hour >= 11 && hour < 15) return 'lunch';
  if (hour >= 16 && hour < 21) return 'dinner';
  return 'snack';
}

const key = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();

/** Tidy a typed name. If it matches a saved meal (any capitalization), that spelling is used. */
export function matchSaved(typed: string, saved: string[]): string {
  const t = typed.trim().replace(/\s+/g, ' ');
  return saved.find((m) => key(m) === key(t)) ?? t;
}

/** The saved list after adding a meal (unchanged if it's already there). */
export function withSavedMeal(saved: string[], name: string): string[] {
  const t = name.trim().replace(/\s+/g, ' ');
  if (!t || saved.some((m) => key(m) === key(t))) return saved;
  return [...saved, t];
}

export interface Draft {
  slot: MealSlot;
  /** A saved meal that was tapped. */
  meal: string | null;
  /** True when "+ New" is open. */
  isNew: boolean;
  newText: string;
  keep: boolean;
  protein: ProteinLevel | null;
  /** null = Ask me later. */
  sat: MealSat | null;
}

export const freshDraft = (slot: MealSlot): Draft => ({
  slot,
  meal: null,
  isNew: false,
  newText: '',
  keep: true,
  protein: null,
  sat: null,
});

/** What's missing before Log it can save, or null when it's ready. */
export function draftProblem(d: Draft): string | null {
  if (d.isNew ? !d.newText.trim() : !d.meal) return d.isNew ? 'Type what you had.' : 'Pick what you had, or tap + New.';
  if (!d.protein) return 'Was there protein in it?';
  return null;
}

/** Meals that had at least some protein. */
export function proteinCount(meals: Pick<MealEntry, 'protein'>[]): number {
  return meals.filter((m) => m.protein !== 'nah').length;
}

/** "Protein in 2 of 3", or '' before anything is logged. */
export function tally(meals: Pick<MealEntry, 'protein'>[]): string {
  return meals.length ? `Protein in ${proteinCount(meals)} of ${meals.length}` : '';
}

const CHEERS = ['Nice. That counts.', 'Logged. Keep it rolling.', 'Got it. Easy win.', 'Solid. Your future self says thanks.'];

/** The line shown right after logging. `meals` includes the one just logged. */
export function nodText(meals: Pick<MealEntry, 'protein'>[], savedNew: boolean): string {
  const last = meals[meals.length - 1];
  const base =
    !last || last.protein === 'nah'
      ? 'Logged. No stress, next meal is a fresh shot.'
      : `${CHEERS[meals.length % CHEERS.length]} ${tally(meals)} today.`;
  return savedNew ? `${base} Saved to your meals.` : base;
}

/**
 * Meals still waiting on "How'd it sit?", oldest first. For the check-ins
 * (noon nudge, 5 pm wrap-up) to ask about.
 */
export function mealsToRate<T extends Pick<MealEntry, 'date' | 'sat' | 'createdAt'>>(meals: T[], date: string): T[] {
  return meals
    .filter((m) => m.date === date && m.sat === null)
    .sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0));
}

/** How long after eating before the card asks how a meal sat. */
export const RATE_AFTER_MS = 60 * 60 * 1000;

/**
 * The meal the card should ask about now: the oldest one on this day still
 * on "Ask me later", logged at least an hour ago (any time on a past day).
 */
export function mealToAsk<T extends Pick<MealEntry, 'id' | 'date' | 'sat' | 'createdAt'>>(
  meals: T[],
  date: string,
  now: number,
  skipped: string[] = [],
): T | null {
  return (
    mealsToRate(meals, date).find(
      (m) => !skipped.includes(m.id) && now - Date.parse(m.createdAt) >= RATE_AFTER_MS,
    ) ?? null
  );
}
