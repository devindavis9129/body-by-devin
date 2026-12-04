// The things the How I feel card can track. All are 1 to 5.
// higherIsBetter tells the chip colors which end is "good".
import type { FeelItemId, GutTag, Rating } from '../../data';

export interface FeelItem {
  id: FeelItemId;
  name: string;
  higherIsBetter: boolean;
  words: [string, string, string, string, string];
  hint?: string;
}

export const FEEL_ITEMS: FeelItem[] = [
  { id: 'mood', name: 'Mood', higherIsBetter: true, words: ['Rough', 'Low', 'Okay', 'Good', 'Great'] },
  { id: 'energy', name: 'Energy', higherIsBetter: true, words: ['Drained', 'Low', 'Okay', 'Good', 'Charged'] },
  { id: 'stress', name: 'Stress', higherIsBetter: false, words: ['Calm', 'Mild', 'Some', 'High', 'Maxed'] },
  { id: 'gut', name: 'Gut', higherIsBetter: false, words: ['Settled', 'Slightly off', 'Off', 'Rough', 'Bad'] },
  { id: 'sleep', name: 'Sleep', higherIsBetter: true, words: ['Awful', 'Poor', 'Okay', 'Good', 'Great'], hint: 'How you slept last night' },
  { id: 'motivation', name: 'Motivation', higherIsBetter: true, words: ['None', 'Low', 'Some', 'Good', 'Fired up'] },
  { id: 'focus', name: 'Focus', higherIsBetter: true, words: ['Foggy', 'Scattered', 'Okay', 'Clear', 'Locked in'] },
  { id: 'connection', name: 'Connection', higherIsBetter: true, words: ['Isolated', 'Distant', 'Okay', 'Connected', 'Very connected'] },
  { id: 'stiffness', name: 'Stiffness', higherIsBetter: false, words: ['None', 'A little', 'Some', 'A lot', 'Locked up'], hint: 'Whole body. Mark where on the body map.' },
];

/** On when the goal is first picked. */
export const DEFAULT_FEEL_ITEMS: FeelItemId[] = ['mood', 'energy', 'stress', 'gut'];

export const GUT_TAGS: { id: GutTag; label: string }[] = [
  { id: 'bloated', label: 'Bloated' },
  { id: 'gassy', label: 'Gassy' },
  { id: 'upset', label: 'Upset' },
];

export const RATINGS: Rating[] = [1, 2, 3, 4, 5];

export const feelItem = (id: FeelItemId): FeelItem => FEEL_ITEMS.find((i) => i.id === id)!;

/** 0 = worst, 1 = best, whichever way the item runs. */
export function goodness(item: FeelItem, score: Rating): number {
  return item.higherIsBetter ? (score - 1) / 4 : (5 - score) / 4;
}

/** Picked chip color: warm (rough) to amber to teal (good). Reads in light and dark. */
export function chipColor(item: FeelItem, score: Rating): string {
  const g = goodness(item, score);
  const warm = [227, 135, 111];
  const mid = [226, 194, 107];
  const teal = [142, 197, 179];
  const mix = (a: number[], b: number[], t: number) => a.map((n, i) => Math.round(n + (b[i] - n) * t));
  const c = g < 0.5 ? mix(warm, mid, g * 2) : mix(mid, teal, (g - 0.5) * 2);
  return `rgb(${c.join(', ')})`;
}
