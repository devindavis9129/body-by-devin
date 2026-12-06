// Food: plain rules for the Today card (no storage, easy to test).
import type { FoodTag, MealEntry, MealFeel, MealSlot, Portion, SavedMeal } from '../../data';

export const SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export const SLOT_LABELS: Record<MealSlot, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snack',
};

/** The good stuff. */
export const GOOD_TAGS: FoodTag[] = ['protein', 'veggies', 'fruit', 'whole-grains'];
/** Common culprits for bloating, gas, heartburn, or feeling sluggish. */
export const CULPRIT_TAGS: FoodTag[] = [
  'dairy',
  'gluten',
  'fried',
  'sugar',
  'spicy',
  'beans',
  'onion-garlic',
  'processed',
  'salty',
  'fizzy',
  'sweeteners',
  'alcohol',
  'caffeine',
];

export const TAG_LABELS: Record<FoodTag, string> = {
  protein: 'Protein',
  veggies: 'Veggies',
  fruit: 'Fruit',
  'whole-grains': 'Whole grains',
  dairy: 'Dairy',
  gluten: 'Bread/gluten',
  fried: 'Fried',
  sugar: 'Sugar/sweets',
  spicy: 'Spicy',
  beans: 'Beans',
  'onion-garlic': 'Onion/garlic',
  processed: 'Processed',
  salty: 'Salty',
  fizzy: 'Fizzy drinks',
  sweeteners: 'Sweeteners',
  alcohol: 'Alcohol',
  caffeine: 'Caffeine',
};

export const PORTIONS: Portion[] = ['light', 'regular', 'big'];
export const PORTION_LABELS: Record<Portion, string> = { light: 'Light', regular: 'Regular', big: 'Big' };

/** Choices for "How'd it feel?". Good can't be picked with the others. */
export const FEELS: MealFeel[] = ['good', 'bloated', 'sluggish', 'heartburn', 'gassy'];
export const FEEL_LABELS: Record<MealFeel, string> = {
  good: 'Good',
  bloated: 'Bloated',
  sluggish: 'Sluggish',
  heartburn: 'Heartburn',
  gassy: 'Gassy',
  meh: 'Meh',
};

/** Quick picks for protein grams. */
export const GRAM_PICKS = [10, 20, 30, 40];

/** Tap one feel: Good clears the others, the others clear Good. */
export function toggleFeel(current: MealFeel[], f: MealFeel): MealFeel[] {
  if (current.includes(f)) return current.filter((x) => x !== f);
  if (f === 'good') return ['good'];
  return [...current.filter((x) => x !== 'good'), f];
}

export function toggleTag(current: FoodTag[], t: FoodTag): FoodTag[] {
  return current.includes(t) ? current.filter((x) => x !== t) : [...current, t];
}

/** Felt off = anything picked other than Good. */
export const feltOff = (feel: MealFeel[] | null) => !!feel && feel.some((f) => f !== 'good');

/** What the tag on a logged meal says. */
export function feelTag(feel: MealFeel[] | null): string {
  if (!feel || feel.length === 0) return "How'd it feel?";
  return feel.map((f) => FEEL_LABELS[f]).join(', ');
}

/** The meal picked when the card opens, by time of day. */
export function slotForHour(hour: number): MealSlot {
  if (hour >= 4 && hour < 11) return 'breakfast';
  if (hour >= 11 && hour < 15) return 'lunch';
  if (hour >= 16 && hour < 21) return 'dinner';
  return 'snack';
}

const key = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();

/** The saved meal with this name (any capitalization), if there is one. */
export function findSaved(saved: SavedMeal[], name: string): SavedMeal | undefined {
  return saved.find((m) => key(m.name) === key(name));
}

/** Tidy a typed name. If it matches a saved meal, that spelling is used. */
export function matchSaved(typed: string, saved: SavedMeal[]): string {
  return findSaved(saved, typed)?.name ?? typed.trim().replace(/\s+/g, ' ');
}

/**
 * The saved list after logging a meal: a new meal is added at the end (when
 * addIfNew), and an existing one remembers this time's tags and grams.
 */
export function rememberMeal(saved: SavedMeal[], meal: SavedMeal, addIfNew: boolean): SavedMeal[] {
  const name = meal.name.trim().replace(/\s+/g, ' ');
  if (!name) return saved;
  const i = saved.findIndex((m) => key(m.name) === key(name));
  if (i === -1) return addIfNew ? [...saved, { ...meal, name }] : saved;
  const old = saved[i];
  const same =
    old.proteinGrams === meal.proteinGrams &&
    old.tags.length === meal.tags.length &&
    old.tags.every((t) => meal.tags.includes(t));
  if (same) return saved;
  return saved.map((m, j) => (j === i ? { ...m, tags: meal.tags, proteinGrams: meal.proteinGrams } : m));
}

export interface Draft {
  slot: MealSlot;
  /** A saved meal that was tapped. */
  meal: string | null;
  /** True when "+ New" is open. */
  isNew: boolean;
  newText: string;
  keep: boolean;
  tags: FoodTag[];
  portion: Portion;
  /** Typed text, so the box can be empty. '' = not tracked. */
  grams: string;
  /** null = Ask me later. */
  feel: MealFeel[] | null;
}

export const freshDraft = (slot: MealSlot): Draft => ({
  slot,
  meal: null,
  isNew: false,
  newText: '',
  keep: true,
  tags: [],
  portion: 'regular',
  grams: '',
  feel: null,
});

/** Typed grams as a whole number from 1 to 300, or null if blank or not usable. */
export function gramsValue(text: string): number | null {
  const t = text.trim();
  const n = Number(t);
  return t && Number.isFinite(n) && n >= 1 && n <= 300 ? Math.round(n) : null;
}

/** What's missing before Log it can save, or null when it's ready. */
export function draftProblem(d: Draft): string | null {
  if (d.isNew ? !d.newText.trim() : !d.meal) return d.isNew ? 'Type what you had.' : 'Pick what you had, or tap + New.';
  if (d.tags.length === 0) return 'Tap at least one thing that was in it.';
  if (d.grams.trim() && !gramsValue(d.grams)) return 'Protein grams should be a number from 1 to 300.';
  return null;
}

type Counted = Pick<MealEntry, 'tags' | 'proteinGrams' | 'feel'>;

export const proteinGramsTotal = (meals: Counted[]) => meals.reduce((sum, m) => sum + (m.proteinGrams ?? 0), 0);

/** "2 meals · 45 g protein · 1 felt off". Grams show once some are tracked. */
export function summary(meals: Counted[]): string {
  if (meals.length === 0) return 'Nothing logged yet';
  const parts = [`${meals.length} ${meals.length === 1 ? 'meal' : 'meals'}`];
  const grams = proteinGramsTotal(meals);
  if (grams > 0) parts.push(`${grams} g protein`);
  else parts.push(`protein in ${meals.filter((m) => m.tags.includes('protein')).length}`);
  const off = meals.filter((m) => feltOff(m.feel)).length;
  if (off > 0) parts.push(`${off} felt off`);
  return parts.join(' · ');
}

/**
 * The straight-talk line shown right after logging. `meals` is the day so far,
 * including the one just logged (last). No cushioning, no shaming.
 */
export function nodText(meals: (Counted & Pick<MealEntry, 'portion'>)[], savedNew: boolean, sick = false): string {
  const m = meals[meals.length - 1];
  if (!m) return 'Logged.';
  // Sick: no nudges, just credit for eating (Dec 6, 2026).
  if (sick) return `Logged. Anything you can keep down counts. Keep the fluids going.${savedNew ? ' Saved to your meals.' : ''}`;
  const count = (t: FoodTag) => meals.filter((x) => x.tags.includes(t)).length;
  const culprits = m.tags.filter((t) => CULPRIT_TAGS.includes(t));
  let line: string;
  if (m.tags.includes('fried') && count('fried') >= 2) line = `Fried #${count('fried')} today. Keep an eye on how it sits.`;
  else if (m.tags.includes('alcohol') && count('alcohol') >= 2) line = `Alcohol #${count('alcohol')} today. Water in between helps.`;
  else if (m.portion === 'big' && culprits.length >= 2)
    line = `Big plate with ${culprits.length} culprits in it. Watch how this one sits.`;
  else if (!m.tags.includes('protein')) line = 'No protein that time. Get some in next meal.';
  else if (m.proteinGrams) line = `Logged. ${proteinGramsTotal(meals)} g protein today.`;
  else if (m.tags.includes('veggies')) line = 'Protein and veggies. That one counts.';
  else line = `Logged. Protein in ${count('protein')} of ${meals.length} today.`;
  return savedNew ? `${line} Saved to your meals.` : line;
}

/** How long after eating before the card asks how a meal felt. */
export const RATE_AFTER_MS = 60 * 60 * 1000;

/**
 * Meals still waiting on "How'd it feel?", oldest first. For the check-ins
 * (noon nudge, 5 pm wrap-up) to ask about too.
 */
export function mealsToRate<T extends Pick<MealEntry, 'date' | 'feel' | 'createdAt'>>(meals: T[], date: string): T[] {
  return meals
    .filter((m) => m.date === date && m.feel === null)
    .sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0));
}

/** The meal to ask about now: the oldest one on this day still waiting, logged an hour ago or more. */
export function mealToAsk<T extends Pick<MealEntry, 'id' | 'date' | 'feel' | 'createdAt'>>(
  meals: T[],
  date: string,
  now: number,
  skipped: string[] = [],
): T | null {
  return (
    mealsToRate(meals, date).find((m) => !skipped.includes(m.id) && now - Date.parse(m.createdAt) >= RATE_AFTER_MS) ??
    null
  );
}
