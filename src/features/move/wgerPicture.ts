// "How to" pictures from wger: which match to show for a move.
import type { WgerExercise } from '../../services/wger';

/** Matches that actually have a picture, best first. */
export function withPictures(results: WgerExercise[]): WgerExercise[] {
  return results.filter((ex) => ex.images.length > 0);
}

/** The main picture of an exercise (or its first one). */
export function mainImage(ex: WgerExercise) {
  return ex.images.find((img) => img.isMain) ?? ex.images[0];
}

/**
 * What to show: the match you picked, nothing if you picked "No picture"
 * (0), or the first search result with a picture.
 */
export function chooseMatch(results: WgerExercise[], pick: number | undefined): WgerExercise | null {
  if (pick === 0) return null;
  const pics = withPictures(results);
  if (pick) return pics.find((ex) => ex.id === pick) ?? null;
  return pics[0] ?? null;
}
