/**
 * THE trusted source registry. Mirrors claude/trusted-sources.md (the source
 * of truth). Every health or fitness fact in the app must cite one or more of
 * these ids. To add a source: update the doc first, then add it here.
 *
 * `license` is copied exactly from the doc's "License / rules" column.
 * `use` is copied exactly from the doc's "Use" column.
 * `rules` is how the app must handle the source, in plain words.
 */

export type SourceCategory = 'movement' | 'food' | 'digestion' | 'sleep' | 'sick' | 'pain' | 'mindset';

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

  // ---------- Sleep (added Dec 5, 2026) ----------
  {
    id: 'cdc-sleep',
    name: 'CDC, "About Sleep"',
    shortName: 'CDC',
    url: 'https://www.cdc.gov/sleep/about/',
    category: 'sleep',
    canFetchData: false,
    license: 'US gov, cite it. Use its "talk to a provider" line as an in-app guardrail',
    use: 'Adult target (7+ hours), sleep habits, signs of poor sleep quality, when to talk to a provider. Added Dec 5',
    rules: `${READ_ONLY} Its provider line is shown under the sleep tips.`,
    lastChecked: '2026-12-05',
  },
  {
    id: 'aasm-sleep',
    name: 'AASM, "Healthy Sleep Habits"',
    shortName: 'AASM',
    url: 'https://sleepeducation.org/healthy-sleep/healthy-sleep-habits/',
    category: 'sleep',
    canFetchData: false,
    license: "Read only. Paraphrase and link, don't copy",
    use: 'The 14 healthy sleep habits behind "Have you tried?" (steady wake time, get up after 20 min awake, screens off 30 min before bed, etc.); notes habits are a core part of CBT-I. Added Dec 5',
    rules: READ_ONLY,
    lastChecked: '2026-12-05',
  },
  {
    id: 'cdc-niosh-sleep',
    name: 'CDC NIOSH, "Improve Sleep"',
    shortName: 'CDC NIOSH',
    url: 'https://www.cdc.gov/niosh/blogs/2020/sleep.html',
    category: 'sleep',
    canFetchData: false,
    license: 'US gov, cite it',
    use: 'Morning bright light tip. Added Dec 5',
    rules: READ_ONLY,
    lastChecked: '2026-12-05',
  },

  // ---------- Feeling sick (added Dec 6, 2026) ----------
  {
    id: 'cdc-cold',
    name: 'CDC, "Manage Common Cold"',
    shortName: 'CDC',
    url: 'https://www.cdc.gov/common-cold/treatment/',
    category: 'sick',
    canFetchData: false,
    license: 'US gov, cite it. Use its "seek medical care" list as an in-app guardrail',
    use: 'Self-care steps (rest, fluids, humidifier, saline, steam, lozenges, honey) and when to see a provider, for the "I\'m sick" card. Added Dec 6',
    rules: READ_ONLY,
    lastChecked: '2026-12-06',
  },
  {
    id: 'cdc-flu-signs',
    name: 'CDC, "Signs and Symptoms of Flu"',
    shortName: 'CDC',
    url: 'https://www.cdc.gov/flu/signs-symptoms/',
    category: 'sick',
    canFetchData: false,
    license: 'US gov, cite it',
    use: 'Emergency warning signs in adults ("get care right away") for the "I\'m sick" card. Added Dec 6',
    rules: READ_ONLY,
    lastChecked: '2026-12-06',
  },

  // ---------- Chronic pain (Dec 8, 2026) ----------
  {
    id: 'niams-back',
    name: 'NIAMS (NIH), "Living With Back Pain"',
    shortName: 'NIAMS',
    url: 'https://www.niams.nih.gov/community-outreach-initiative/understanding-muscle-health/living-with-back-pain',
    category: 'pain',
    canFetchData: false,
    license: 'US gov, cite it. Use its "see a doctor" list as an in-app guardrail',
    use: 'Back tips (heat or cold, stay active and ease back in, move often when sitting, sleep positions, carry less) and when to see a doctor, for the chronic pain "What helps" panel. Added Dec 8',
    rules: `${READ_ONLY} Show its "see a doctor" signs with the back tips.`,
    lastChecked: '2026-12-08',
  },
  {
    id: 'acp-lbp',
    name: 'American College of Physicians, low back pain guideline (2017, Annals of Internal Medicine)',
    shortName: 'ACP guideline',
    url: 'https://www.acpjournals.org/doi/10.7326/M16-2367',
    category: 'pain',
    canFetchData: false,
    license: "Read only. Cite and link, don't copy",
    use: 'Backs up heat, exercise, yoga, tai chi, mindfulness and relaxation for long-term low back pain. Added Dec 8',
    rules: `${READ_ONLY}`,
    lastChecked: '2026-12-08',
  },
  {
    id: 'medlineplus',
    name: 'MedlinePlus (NLM)',
    shortName: 'MedlinePlus',
    url: 'https://medlineplus.gov/',
    category: 'pain',
    canFetchData: false,
    license: "US gov site. Encyclopedia text is A.D.A.M. copyrighted: paraphrase and link, don't copy",
    use: 'Neck, shoulder, hip, knee and headache self-care and "when to contact a provider" lists for the "What helps" panel. Added Dec 8',
    rules: `${READ_ONLY} Link the exact page used.`,
    lastChecked: '2026-12-08',
  },
  {
    id: 'nccih-pain',
    name: 'NCCIH (NIH), "Mind and Body Approaches for Chronic Pain"',
    shortName: 'NCCIH',
    url: 'https://www.nccih.nih.gov/health/providers/digest/mind-and-body-approaches-for-chronic-pain',
    category: 'pain',
    canFetchData: false,
    license: 'US gov, cite it',
    use: 'Mind and body practices (yoga, tai chi, mindfulness, relaxation) may modestly help day-to-day chronic pain. Added Dec 8',
    rules: `${READ_ONLY} Say "may help a little", not "treats".`,
    lastChecked: '2026-12-08',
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
  {
    id: 'va-ncptsd-apps',
    name: "VA National Center for PTSD apps",
    shortName: "VA PTSD apps",
    url: 'https://www.ptsd.va.gov/appvid/mobile/index.asp',
    category: 'mindset',
    canFetchData: false,
    license: "US gov. Paraphrase and cite. Mindfulness Coach has pilot RCT support",
    use: "Model for gradual self-guided practice; tool ideas",
    rules: `${READ_ONLY} Use as a model for gradual self-guided practice.`,
    lastChecked: '2026-12-04',
  },
  {
    id: 'va-moving-forward',
    name: "VA Moving Forward",
    shortName: "VA Moving Forward",
    url: 'https://www.veterantraining.va.gov/movingforward/',
    category: 'mindset',
    canFetchData: false,
    license: "US gov. Free, anonymous. Link out",
    use: "Problem-solving model and \"Learn more\" link for Solve it. Added Dec 4",
    rules: `${READ_ONLY} Link out to the free course.`,
    lastChecked: '2026-12-04',
  },
  {
    id: 'nccih',
    name: "NCCIH (NIH), meditation, mindfulness and relaxation pages",
    shortName: "NCCIH",
    url: 'https://www.nccih.nih.gov/health/meditation-and-mindfulness-what-you-need-to-know',
    category: 'mindset',
    canFetchData: false,
    license: "US gov, cite it",
    use: "Evidence check and safety notes (about 8% negative effects, similar to therapy)",
    rules: `${READ_ONLY}`,
    lastChecked: '2026-12-04',
  },
  {
    id: 'nimh',
    name: "NIMH",
    shortName: "NIMH",
    url: 'https://www.nimh.nih.gov/',
    category: 'mindset',
    canFetchData: false,
    license: "US gov, cite it",
    use: "Plain-language psychoeducation",
    rules: `${READ_ONLY}`,
    lastChecked: '2026-12-04',
  },
  {
    id: 'samhsa-988',
    name: "SAMHSA / 988 Suicide & Crisis Lifeline",
    shortName: "988 Lifeline",
    url: 'https://988lifeline.org/',
    category: 'mindset',
    canFetchData: false,
    license: "US gov. Link out",
    use: "Safety floor and crisis link",
    rules: `Link out. Keep the call and text link one tap away in Mind.`,
    lastChecked: '2026-12-04',
  },
  {
    id: 'ndvh',
    name: "National Domestic Violence Hotline",
    shortName: "DV Hotline",
    url: 'https://www.thehotline.org/',
    category: 'mindset',
    canFetchData: false,
    license: "Link out; show call and text numbers",
    use: "Safety link in radical acceptance (\"Someone is hurting me\"). Added Dec 4",
    rules: `Link out and show the call and text numbers.`,
    lastChecked: '2026-12-04',
  },
  {
    id: 'ucla-mindful',
    name: "UCLA Mindful free guided meditations",
    shortName: "UCLA Mindful",
    url: 'https://www.uclahealth.org/programs/uclamindful/free-guided-meditations',
    category: 'mindset',
    canFetchData: false,
    license: "CC BY-NC-ND 4.0: credit, no edits, non-commercial. Revisit if the app charges",
    use: "Audio practices (body scan, working with difficulties, etc.)",
    rules: `Link or stream only, with credit. No edits. Non-commercial: revisit if the app ever charges.`,
    lastChecked: '2026-12-04',
  },
  {
    id: 'cleveland-clinic',
    name: "Cleveland Clinic Health Essentials",
    shortName: "Cleveland Clinic",
    url: 'https://health.clevelandclinic.org/',
    category: 'mindset',
    canFetchData: false,
    license: "Read only. Link out, don't copy",
    use: "Plain-language \"Learn more\" pages (e.g., 5-4-3-2-1 grounding). Added Dec 4",
    rules: `${READ_ONLY}`,
    lastChecked: '2026-12-04',
  },
  {
    id: 'greater-good',
    name: "Greater Good in Action (UC Berkeley)",
    shortName: "Greater Good",
    url: 'https://ggia.berkeley.edu/',
    category: 'mindset',
    canFetchData: false,
    license: "Read only. Link out, don't copy",
    use: "\"Learn more\" pages for mindfulness practices (e.g., body scan) with research summaries. Added Dec 4",
    rules: `${READ_ONLY}`,
    lastChecked: '2026-12-04',
  },
  {
    id: 'abct',
    name: "ABCT fact sheets",
    shortName: "ABCT",
    url: 'https://www.abct.org/fact-sheets/',
    category: 'mindset',
    canFetchData: false,
    license: "Read only. Link out, don't copy",
    use: "Plain-language \"Learn more\" pages for DBT/CBT skills (e.g., STOP links to the DBT fact sheet). Added Dec 4",
    rules: `${READ_ONLY}`,
    lastChecked: '2026-12-04',
  },
  {
    id: 'uw-mbrp',
    name: "UW Addictive Behaviors Research Center, MBRP",
    shortName: "UW MBRP",
    url: 'https://depts.washington.edu/abrc/mbrp/',
    category: 'mindset',
    canFetchData: false,
    license: "Read only. Link out, don't copy",
    use: "Urge surfing and mindfulness-based relapse prevention \"Learn more.\" Added Dec 4",
    rules: `${READ_ONLY}`,
    lastChecked: '2026-12-04',
  },
  {
    id: 'beck',
    name: "Beck Institute (CBT)",
    shortName: "Beck Institute",
    url: 'https://beckinstitute.org/',
    category: 'mindset',
    canFetchData: false,
    license: "Read only. Write the tool in our own words",
    use: "Reference for thought records and cognitive restructuring",
    rules: `${READ_ONLY} Write every tool in our own words.`,
    lastChecked: '2026-12-04',
  },
  {
    id: 'linehan-dbt',
    name: "Linehan, DBT Skills Training (Guilford)",
    shortName: "DBT Skills Training",
    url: 'https://www.guilford.com/books/DBT-Skills-Training-Manual/Marsha-Linehan/9781462516995',
    category: 'mindset',
    canFetchData: false,
    license: "Copyrighted, personal use only. Skill names fine; all text in our own words",
    use: "Reference for STOP, TIPP and other skills",
    rules: `Copyrighted. Skill names are fine; never copy handouts or worksheets. All text in our own words.`,
    lastChecked: '2026-12-04',
  },
  {
    id: 'act-harris',
    name: "Russ Harris / ACBS (ACT)",
    shortName: "ACT (Russ Harris)",
    url: 'https://www.actmindfully.com.au/free-stuff/',
    category: 'mindset',
    canFetchData: false,
    license: "Worksheets personal use only. Use the ideas, write our own version",
    use: "Reference for dropping anchor, defusion, values; free resources page OK as a \"Learn more\" link",
    rules: `Worksheets are personal use only. Use the ideas and write our own version.`,
    lastChecked: '2026-12-04',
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
