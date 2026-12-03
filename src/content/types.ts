import type { SourceId } from './sources';

/**
 * Every tip, exercise, or food fact shown in the app carries a Citation.
 * No citation, no showing it.
 */
export interface Citation {
  /** One or more ids from src/content/sources.ts. Must not be empty. */
  sourceIds: SourceId[];
  /** Optional deep link to the exact page or record (otherwise the source's home page). */
  sourceUrl?: string;
  /** Optional credit line the source requires (wger authors, Open Food Facts, USDA ARS). */
  attribution?: string;
}

/** A short piece of advice written in the app's own words. */
export interface Tip extends Citation {
  id: string;
  title: string;
  body: string;
  category: 'movement' | 'food' | 'digestion' | 'mindset';
}
