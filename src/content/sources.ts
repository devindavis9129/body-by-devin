/**
 * THE trusted source registry. Mirrors claude/trusted-sources.md (the source
 * of truth). Every health or fitness fact in the app must cite one or more of
 * these ids. To add a source: update the doc first, then add it here.
 *
 * `license` is copied exactly from the doc's "License / rules" column.
 * `use` is copied exactly from the doc's "Use" column.
 * `rules` is how the app must handle the source, in plain words.
 */

export type SourceCategory = 'movement' | 'food' | 'digestion' | 'mindset';

export interface TrustedSource {
  id: string;
  /** Full name, as in the doc. */
  name: string;
  /** Short name for badges, e.g. "Source: NIDDK". */
  shortName: string;
  url: string;
  category: SourceCategory;
  /** True only if the app is allowed to pull data from it through an API. */
  canFetchData: boolean;
  /** Exactly as written in the doc. */
  license: string;
  /** What we use it for, exactly as written in the doc. */
  use: string;
  /** How the app must handle it. */
  rules: string;
  /** When this entry was last reviewed against the doc (YYYY-MM-DD). */
  lastChecked: string;
}

const READ_ONLY =
  'Read only. Paraphrase in the app\'s own voice and link to it. Never copy its text or images.';

export const SOURCES = [
  // ---------- Movement and exercise ----------
  {
    id: 'hhs-pag',
    name: 'Physical Activity Guidelines for Americans, 2nd ed. (HHS)',
    shortName: 'HHS Physical Activity Guidelines',
    url: 'https://odphp.health.gov/our-work/nutrition-physical-activity/physical-activity-guidelines',
    category: 'movement',
    canFetchData: false,
    license: 'US gov, cite it. Note: from 2018',
    use: 'Weekly activity targets, baseline advice',
    rules: `${READ_ONLY} Mention that the guidelines are from 2018 where it matters.`,
    lastChecked: '2026-12-03',
  },
  {
    id: 'ace',
    name: 'ACE Exercise Library',
    shortName: 'ACE',
    url: 'https://www.acefitness.org/resources/everyone/exercise-library/',
    category: 'movement',
    canFetchData: false,
    license: 'Read only. Do NOT copy text or photos into the app',
    use: 'Checking form, cues, beginner/intermediate/advanced levels',
    rules: `${READ_ONLY} Use it to check form cues and levels for in-house routines.`,
    lastChecked: '2026-12-03',
  },
  {
    id: 'wger',
    name: 'wger',
    shortName: 'wger',
    url: 'https://wger.de',
    category: 'movement',
    canFetchData: true,
    license:
      'Open source. Each exercise has its own author/license fields; keep attribution',
    use: 'Exercise data: names, muscles, equipment, images',
    rules:
      'Pull through src/services/wger.ts only. Keep each exercise\'s and image\'s author and license, and show them wherever the exercise is shown.',
    lastChecked: '2026-12-03',
  },
  {
    id: 'nhs-c25k',
    name: 'NHS Couch to 5K',
    shortName: 'NHS Couch to 5K',
    url: 'https://www.nhs.uk/better-health/get-active/get-running-with-couch-to-5k/couch-to-5k-running-plan/',
    category: 'movement',
    canFetchData: false,
    license: 'UK gov (NHS). Read only; cite and link it',
    use: 'Reference for the walk-to-run plan: 9 weeks, 3 runs a week with rest days, ending at 30 minutes of running',
    rules: `${READ_ONLY} The Runner plan is written in-house; it uses this only as a reference for pacing the weeks.`,
    lastChecked: '2026-12-04',
  },

  // ---------- Food and nutrition ----------
  {
    id: 'usda-fdc',
    name: 'USDA FoodData Central',
    shortName: 'USDA FoodData Central',
    url: 'https://fdc.nal.usda.gov',
    category: 'food',
    canFetchData: true,
    license: 'Public domain (CC0). Cite USDA ARS',
    use: 'Nutrients for whole foods (protein, fiber, etc.)',
    rules:
      'Pull through src/services/fdc.ts only (needs a free data.gov key, 1,000 requests/hour). Credit USDA Agricultural Research Service.',
    lastChecked: '2026-12-03',
  },
  {
    id: 'open-food-facts',
    name: 'Open Food Facts',
    shortName: 'Open Food Facts',
    url: 'https://world.openfoodfacts.org',
    category: 'food',
    canFetchData: true,
    license: 'ODbL share-alike. Fine for personal beta; review before public launch',
    use: 'Packaged foods, barcodes',
    rules:
      'Pull through src/services/openFoodFacts.ts only. Always show the attribution line. License must be reviewed before any public launch.',
    lastChecked: '2026-12-03',
  },
  {
    id: 'dga-2025',
    name: 'Dietary Guidelines 2025-2030 (RealFood.gov)',
    shortName: 'Dietary Guidelines 2025-2030',
    url: 'https://realfood.gov',
    category: 'food',
    canFetchData: false,
    license:
      'US gov. Somewhat contested; cross-check with Harvard Nutrition Source',
    use: 'Big-picture eating guidance (protein each meal, whole foods, less added sugar)',
    rules: `${READ_ONLY} Cross-check any claim with Harvard Nutrition Source and cite both when they agree.`,
    lastChecked: '2026-12-03',
  },
  {
    id: 'harvard-nutrition',
    name: 'Harvard T.H. Chan Nutrition Source',
    shortName: 'Harvard Nutrition Source',
    url: 'https://nutritionsource.hsph.harvard.edu',
    category: 'food',
    canFetchData: false,
    license: 'Read only',
    use: 'Second opinion on nutrition claims',
    rules: READ_ONLY,
    lastChecked: '2026-12-03',
  },

  // ---------- Bloating and digestion ----------
  {
    id: 'niddk-gas',
    name: 'NIDDK (NIH), "Gas in the Digestive Tract"',
    shortName: 'NIDDK',
    url: 'https://www.niddk.nih.gov/health-information/digestive-diseases/gas-digestive-tract',
    category: 'digestion',
    canFetchData: false,
    license:
      'US gov, cite it. Use its "talk to a doctor if..." list as an in-app guardrail',
    use: 'Habit tips (eat slowly, sit down, limit gum/fizzy drinks/straws), common trigger foods, when to see a doctor',
    rules: `${READ_ONLY} Its doctor list powers src/content/guardrails.ts.`,
    lastChecked: '2026-12-03',
  },

  // ---------- Mindset ----------
  {
    id: 'va-whole-health',
    name: 'VA Whole Health',
    shortName: 'VA Whole Health',
    url: 'https://www.va.gov/WHOLEHEALTH/',
    category: 'mindset',
    canFetchData: false,
    license: 'US gov. Link out to audio/video rather than rehosting',
    use: 'Mindfulness, grounding, guided meditation ideas',
    rules: `${READ_ONLY} Link out to its audio and video. Never rehost them.`,
    lastChecked: '2026-12-03',
  },
] as const satisfies readonly TrustedSource[];

/** Every valid source id, e.g. "niddk-gas". */
export type SourceId = (typeof SOURCES)[number]['id'];

const byId = new Map<string, TrustedSource>(SOURCES.map((s) => [s.id, s]));

export function getSource(id: string): TrustedSource | undefined {
  return byId.get(id);
}

export function isSourceId(id: string): id is SourceId {
  return byId.has(id);
}

export function sourcesByCategory(category: SourceCategory): TrustedSource[] {
  return SOURCES.filter((s) => s.category === category);
}
