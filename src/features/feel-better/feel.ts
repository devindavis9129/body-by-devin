// How I feel: plain functions, no screens. Each change returns a patch for the day's log.
// The old mood, stiffness and bloat fields are kept in step so Move, History and
// the bloat nudge keep working without changes.
import type { DailyLogFields, FeelItemId, FeelUpdate, GutTag, Rating } from '../../data';
import { DEFAULT_FEEL_ITEMS } from './items';

type Scores = Partial<Record<FeelItemId, Rating>>;
type FeelFields = Pick<DailyLogFields, 'feel' | 'gutTags' | 'feelUpdates' | 'mood' | 'stiffness' | 'bloat'>;
export type FeelPatch = Partial<FeelFields>;

/** Items to show. null in settings means the defaults. */
export function feelItemsOrDefault(items: FeelItemId[] | null | undefined): FeelItemId[] {
  return items ?? DEFAULT_FEEL_ITEMS;
}

/**
 * The day's first log. Logs from before this card only have mood, stiffness and
 * bloat, so those fill in (bloat shows as Gut, tagged Bloated).
 */
export function firstLog(f: FeelFields): { scores: Scores; gutTags: GutTag[] } {
  const feel = f.feel ?? {};
  const scores: Scores = { ...feel };
  let gutTags = f.gutTags ?? [];
  if (!scores.mood && f.mood) scores.mood = f.mood;
  if (!scores.stiffness && f.stiffness) scores.stiffness = f.stiffness;
  if (!scores.gut && f.bloat) {
    scores.gut = f.bloat;
    if (f.bloat > 1 && !gutTags.includes('bloated')) gutTags = [...gutTags, 'bloated'];
  }
  return { scores, gutTags };
}

/** Where things stand right now: the first log with any updates laid on top. */
export function latest(f: FeelFields): { scores: Scores; gutTags: GutTag[] } {
  let { scores, gutTags } = firstLog(f);
  for (const u of f.feelUpdates ?? []) {
    scores = { ...scores, ...u.scores };
    if (u.gutTags || u.scores.gut) gutTags = u.gutTags ?? [];
  }
  return { scores, gutTags };
}

/** Gut counts as bloat only when tagged Bloated. Logged without the tag = 1 (none). */
export function bloatFrom(scores: Scores, gutTags: GutTag[]): Rating | null {
  if (!scores.gut) return null;
  return gutTags.includes('bloated') ? scores.gut : 1;
}

/** Fill in the older fields from the latest values. */
function withMirrors(f: FeelFields, patch: FeelPatch): FeelPatch {
  // patch.feel already holds any older values (from firstLog), so the older fields are
  // left out here; otherwise a cleared score would come back from them.
  const now = latest({ ...f, ...patch, mood: null, stiffness: null, bloat: null });
  return {
    ...patch,
    mood: now.scores.mood ?? null,
    stiffness: now.scores.stiffness ?? null,
    bloat: bloatFrom(now.scores, now.gutTags),
  };
}

/** Tap a chip. Tapping the same number again clears it. Clearing Gut clears its tags. */
export function pickScore(f: FeelFields, id: FeelItemId, score: Rating): FeelPatch {
  const { scores, gutTags } = firstLog(f);
  const feel: Scores = { ...scores };
  if (feel[id] === score) delete feel[id];
  else feel[id] = score;
  return withMirrors(f, { feel, gutTags: id === 'gut' && !feel.gut ? [] : gutTags });
}

export function toggleGutTag(f: FeelFields, tag: GutTag): FeelPatch {
  const { scores, gutTags } = firstLog(f);
  const tags = gutTags.includes(tag) ? gutTags.filter((t) => t !== tag) : [...gutTags, tag];
  return withMirrors(f, { feel: scores, gutTags: tags });
}

/**
 * Smart entry found a bloat number in a text box ("bloated 4/5").
 * It sets Gut, tagged Bloated (or untagged when it's 1, meaning none).
 */
export function setBloat(f: FeelFields, value: Rating): FeelPatch {
  const { scores, gutTags } = firstLog(f);
  const rest = gutTags.filter((t) => t !== 'bloated');
  return withMirrors(f, { feel: { ...scores, gut: value }, gutTags: value > 1 ? [...rest, 'bloated'] : rest });
}

/** "Something changed?" Nothing is added if nothing changed and there's no note. */
export function addFeelUpdate(
  f: FeelFields,
  change: { scores: Scores; gutTags: GutTag[]; note: string },
  at = new Date().toISOString(),
): FeelPatch | null {
  const note = change.note.trim();
  const hasScores = Object.keys(change.scores).length > 0;
  if (!hasScores && !note) return null;
  const entry: FeelUpdate = { at, scores: change.scores };
  if (change.scores.gut) entry.gutTags = change.gutTags;
  if (note) entry.note = note;
  const first = firstLog(f);
  return withMirrors(f, { feel: first.scores, gutTags: first.gutTags, feelUpdates: [...(f.feelUpdates ?? []), entry] });
}

/**
 * The older Mood and Bloat sliders (shown when Feel better is off) also update
 * the card's scores, so switching the goal on later never shows stale numbers.
 */
export function fromOldSlider(f: FeelFields, which: 'mood' | 'bloat', value: Rating | null): FeelPatch {
  const feel: Scores = { ...(f.feel ?? {}) };
  const key = which === 'mood' ? 'mood' : 'gut';
  if (value) feel[key] = value;
  else delete feel[key];
  if (which === 'mood') return { mood: value, feel };
  const rest = (f.gutTags ?? []).filter((t) => t !== 'bloated');
  return { bloat: value, feel, gutTags: value && value > 1 ? [...rest, 'bloated'] : rest };
}

export function toggleFeelItem(items: FeelItemId[], id: FeelItemId): FeelItemId[] {
  return items.includes(id) ? items.filter((i) => i !== id) : [...items, id];
}
