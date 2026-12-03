// Smart entry: reads what someone typed in a Today text box and finds
// things the rest of the app can use. Plain word matching only: it runs on
// the phone, works offline, and nothing typed leaves the device.
// It only suggests. Nothing is saved until the person taps Add.
import type { Feeling, Level, ZoneId } from '../../data';

export type Intensity = 'light' | 'moderate' | 'hard';

export type Found =
  | { kind: 'workout'; zones: ZoneId[]; intensity?: Intensity }
  | { kind: 'feel'; zone: ZoneId; feel: Partial<Record<Feeling, Level>> }
  | { kind: 'water'; cups: number }
  | { kind: 'bloat'; value: 1 | 2 | 3 | 4 | 5 };

/** Which box the text came from. Only Movement treats a bare area name ("legs") as a workout. */
export type BoxKind = 'movement' | 'other';

const LEGS: ZoneId[] = ['quads', 'hamstrings', 'glutes', 'calves'];
const UPPER: ZoneId[] = ['chest', 'back', 'shoulders', 'arms'];
const ALL_BUT_NECK: ZoneId[] = ['shoulders', 'chest', 'arms', 'back', 'core', 'hips', 'glutes', 'quads', 'hamstrings', 'calves'];

/** Words for body areas. Used for both workouts and how areas feel. */
const AREA_WORDS: [RegExp, ZoneId[]][] = [
  [/\bnecks?\b|\btraps\b/, ['neck']],
  [/\bshoulders?\b|\bdelts?\b/, ['shoulders']],
  [/\bchest\b|\bpecs?\b/, ['chest']],
  [/\barms?\b|\bbiceps?\b|\btriceps?\b|\bforearms?\b|\belbows?\b|\bwrists?\b/, ['arms']],
  // "back" alone is too common ("came back"), so it needs a little context.
  [/\b(my|lower|upper|the|and|&) back\b|\bback (day|workout|exercises?|and|&)\b|\blats\b|\bspine\b/, ['back']],
  [/\bcore\b|\babs\b|\bobliques\b|\babdominals?\b/, ['core']],
  [/\bhips?\b|\bhip flexors?\b/, ['hips']],
  [/\bglutes?\b|\bbutt\b|\bbooty\b/, ['glutes']],
  [/\bquads?\b|\bthighs?\b/, ['quads']],
  [/\bhamstrings?\b|\bhammies\b/, ['hamstrings']],
  [/\bcalf\b|\bcalves\b|\bshins?\b/, ['calves']],
  [/\blower body\b/, [...LEGS, 'hips']],
  [/\blegs?\b/, LEGS],
  [/\bupper body\b/, UPPER],
  [/\bfull[- ]body\b|\bwhole body\b/, ALL_BUT_NECK],
];

/** Activities and the areas they work. Only used for workouts. */
const ACTIVITY_WORDS: [RegExp, ZoneId[], Intensity?][] = [
  [/\b(ran|run|runs|running|jog|jogged|jogging|sprints?|sprinted)\b/, LEGS],
  [/\b(walk|walked|walking|hike|hiked|hiking)\b/, ['calves', 'quads', 'glutes'], 'light'],
  [/\b(bike|biked|biking|cycling|cycled|spin|spinning)\b/, ['quads', 'glutes', 'calves']],
  [/\b(swim|swam|swimming)\b/, ['shoulders', 'back', 'arms', 'core']],
  [/\bsquats?\b/, ['quads', 'glutes']],
  [/\blunges?\b/, ['quads', 'glutes', 'hamstrings']],
  [/\bdeadlifts?\b|\brdls?\b/, ['hamstrings', 'glutes', 'back']],
  [/\bpush[- ]?ups?\b|\bbench( press)?\b/, ['chest', 'arms', 'shoulders']],
  [/\bpull[- ]?ups?\b|\bchin[- ]?ups?\b|\brows\b|\browing\b/, ['back', 'arms']],
  [/\bplanks?\b|\bcrunches\b|\bsit[- ]?ups?\b/, ['core']],
  [/\bcurls?\b/, ['arms']],
  [/\b(overhead|shoulder) press\b/, ['shoulders', 'arms']],
];

/** Words that mean "I trained this", so "worked chest" counts outside the Movement box. */
const TRAINED =
  /\b(worked|work ?out|workout|trained|training|lifted|lifting|gym|session|exercises?)\b|\b(legs?|arms?|chest|back|shoulders?|core|glutes?|body) day\b/;

const FEELING_WORDS: [Feeling, RegExp][] = [
  ['stiff', /\b(stiff|stiffness|tight|tightness)\b/],
  ['sore', /\b(sore|soreness|ache|aches|aching|achy)\b/],
  ['pain', /\b(pain|painful|hurts?|hurting|killing me|sharp|injured|injury|tweaked)\b/],
];

const NEGATION = /\b(no|not|never|without|isn'?t|aren'?t|doesn'?t|don'?t|wasn'?t|didn'?t)\b[^.,;]{0,15}$/;
const MILD = /\b(a little|a bit|a tad|slightly|kinda|kind of|somewhat|mildly)\b/;
const STRONG = /\b(really|very|pretty|super|so|quite)\b/;
const SEVERE = /\b(extremely|badly|terrible|terribly|awful|horrible|severe|killing|insanely|crazy)\b/;

const NUMBER_WORDS: Record<string, number> = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  'a couple of': 2, 'a couple': 2, 'couple of': 2, couple: 2, 'a few': 3, few: 3,
};
const CUPS =
  /(\d+(?:\.\d+)?|an?|one|two|three|four|five|six|seven|eight|nine|ten|a couple(?: of)?|couple(?: of)?|a few|few)\s+(cups?|glass(?:es)?)\b/g;

function levelOf(clause: string): Level {
  if (SEVERE.test(clause)) return 'bad';
  if (MILD.test(clause)) return 'mild';
  if (STRONG.test(clause)) return 'moderate';
  return 'mild';
}

function areasIn(clause: string): ZoneId[] {
  return AREA_WORDS.flatMap(([re, zones]) => (re.test(clause) ? zones : []));
}

/** Feelings in a clause that aren't negated ("no pain" doesn't count). */
function feelingsIn(clause: string): Feeling[] {
  return FEELING_WORDS.flatMap(([f, re]) => {
    const m = re.exec(clause);
    if (!m) return [];
    return NEGATION.test(clause.slice(0, m.index)) ? [] : [f];
  });
}

/** Split into short pieces so "ran 3 miles, my hip is sore" keeps each part separate. */
function clausesOf(text: string): string[] {
  const parts = text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .split(/[.;!?\n]+|,|\bbut\b|\bthen\b|\balso\b|\b(?:even )?though\b|\balthough\b|\bwhile\b|\bbecause\b/)
    .map((p) => p.trim())
    .filter(Boolean);
  // "my hip is sore and my neck is tight": two areas with two feelings, so split on "and" too.
  return parts.flatMap((p) => {
    const many = areasIn(p).length > 1 && feelingsIn(p).length > 1;
    return many ? p.split(/\band\b/).map((s) => s.trim()).filter(Boolean) : [p];
  });
}

const RANK: Record<Level, number> = { mild: 1, moderate: 2, bad: 3 };

export function parseEntry(text: string, box: BoxKind): Found[] {
  const found: Found[] = [];
  const worked = new Set<ZoneId>();
  let intensity: Intensity | undefined;
  const feels = new Map<ZoneId, Partial<Record<Feeling, Level>>>();
  let cups = 0;
  let bloat: 1 | 2 | 3 | 4 | 5 | undefined;

  for (const clause of clausesOf(text)) {
    // Water: "2 cups of water", "a glass of water".
    if (/\bwater\b/.test(clause)) {
      for (const m of clause.matchAll(CUPS)) {
        const n = NUMBER_WORDS[m[1]] ?? Number(m[1]);
        if (Number.isFinite(n) && n > 0) cups += n;
      }
    }

    // Bloat: "bloated", "super bloated", "not bloated".
    const b = /\b(bloat|bloated|bloating|bloaty)\b/.exec(clause);
    if (b) {
      const before = clause.slice(0, b.index);
      if (NEGATION.test(before)) bloat = 1;
      else if (/\b(less|not as)\b/.test(before)) bloat = 2;
      else if (SEVERE.test(clause)) bloat = 5;
      else if (MILD.test(clause)) bloat = 2;
      else if (STRONG.test(clause)) bloat = 4;
      else bloat = 3;
    }

    const areas = areasIn(clause);
    const feelings = feelingsIn(clause);

    // How areas feel: "my hip is sore", "tight neck", "back hurts".
    if (feelings.length > 0) {
      const level = levelOf(clause);
      for (const z of areas) {
        const cur = feels.get(z) ?? {};
        for (const f of feelings) {
          const prev = cur[f];
          cur[f] = prev && RANK[prev] > RANK[level] ? prev : level;
        }
        feels.set(z, cur);
      }
      continue; // a clause about how something feels isn't a workout
    }
    if (NEGATION.test(clause) && /\b(no|didn'?t|not)\b/.test(clause)) continue; // "didn't run today"

    // Workouts: activities anywhere, plain area names in Movement or with "worked/day/gym".
    for (const [re, zones, i] of ACTIVITY_WORDS) {
      if (re.test(clause)) {
        zones.forEach((z) => worked.add(z));
        if (i && !intensity) intensity = i;
      }
    }
    if (areas.length > 0 && (box === 'movement' || TRAINED.test(clause))) areas.forEach((z) => worked.add(z));
    if (/\b(hard|intense|heavy|killer|tough|brutal)\b/.test(clause)) intensity = 'hard';
    else if (/\b(easy|light|gentle|slow)\b/.test(clause) && !intensity) intensity = 'light';
  }

  if (worked.size > 0) {
    found.push({ kind: 'workout', zones: [...worked], ...(intensity ? { intensity } : {}) });
  }
  for (const [zone, feel] of feels) found.push({ kind: 'feel', zone, feel });
  if (cups > 0) found.push({ kind: 'water', cups: Math.min(20, Math.round(cups * 10) / 10) });
  if (bloat) found.push({ kind: 'bloat', value: bloat });
  return found;
}
