// Smart entry: reads what someone typed in a Today text box and finds
// things the rest of the app can use. Plain word matching only: it runs on
// the phone, works offline, and nothing typed leaves the device.
// It only suggests. Nothing is saved until the person taps Add.
import type { Feeling, Level, SpotId, ZoneId } from '../../data';

export type Intensity = 'light' | 'moderate' | 'hard';

export type Found =
  | { kind: 'workout'; zones: ZoneId[]; intensity?: Intensity }
  | { kind: 'feel'; zone: ZoneId; feel: Partial<Record<Feeling, Level>> }
  | { kind: 'spot'; spot: SpotId; feel: Partial<Record<Feeling, Level>> }
  /** Water: whole cups (logged one at a time) plus any amount given in oz, mL, or bottles. */
  | { kind: 'water'; cups: number; ml: number }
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
  [/\barms?\b|\bbiceps?\b|\btriceps?\b|\bforearms?\b/, ['arms']],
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

/** Spots that aren't body map areas. Only used for how they feel, never workouts. */
const SPOT_WORDS: [RegExp, SpotId][] = [
  [/\bheads?\b|\bheadaches?\b|\bmigraines?\b/, 'head'],
  [/\belbows?\b/, 'elbows'],
  [/\bwrists?\b/, 'wrists'],
  [/\bhands?\b|\bfingers?\b/, 'hands'],
  [/\bknees?\b/, 'knees'],
  [/\bankles?\b/, 'ankles'],
  [/\bfeet\b|\bfoot\b|\btoes?\b|\bheels?\b/, 'feet'],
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

/** A headache or migraine counts as pain in the head, even without the word "pain". */
const HEADACHE = /\b(headaches?|migraines?)\b/;

const FEELING_WORDS: [Feeling, RegExp][] = [
  ['stiff', /\b(stiff|stiffness|tight|tightness)\b/],
  ['sore', /\b(sore|soreness|ache|aches|aching|achy)\b/],
  ['pain', /\b(pain|painful|hurts?|hurting|killing me|sharp|injured|injury|tweaked)\b/],
];

const NEGATION = /\b(no|not|never|without|isn'?t|aren'?t|doesn'?t|don'?t|wasn'?t|didn'?t)\b[^.,;]{0,15}$/;
const MILD = /\b(a little|a bit|a tad|slightly|kinda|kind of|somewhat|mildly)\b/;
const STRONG = /\b(really|very|pretty|super|so|quite)\b/;
const SEVERE = /\b(bad|extremely|badly|terrible|terribly|awful|horrible|severe|killing|insanely|crazy)\b/;

const NUMBER_WORDS: Record<string, number> = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  'a couple of': 2, 'a couple': 2, 'couple of': 2, couple: 2, 'a few': 3, few: 3,
};
/** mL per US fl oz, same as src/features/water/water.ts. */
const ML_PER_OZ = 29.5735;
/** "20 oz of water", "500 ml", "1.5 liters". */
const AMOUNT = /(\d+(?:\.\d+)?)\s*(oz|ounces?|fl oz|ml|milliliters?|l|liters?|litres?)\b/g;
/** "a bottle of water" (16.9 oz), "a big bottle" (1 liter). */
const BOTTLES =
  /(\d+(?:\.\d+)?|an?|one|two|three|four|five|six|seven|eight|nine|ten|a couple(?: of)?|couple(?: of)?|a few|few)\s+(big |large |small |little )?(water )?bottles?\b/g;
const CUPS =
  /(\d+(?:\.\d+)?|an?|one|two|three|four|five|six|seven|eight|nine|ten|a couple(?: of)?|couple(?: of)?|a few|few)\s+(cups?|glass(?:es)?)\b/g;

function levelOf(text: string): Level {
  // "not too bad" is the opposite of bad.
  const clause = text.replace(/\bnot (too |that |so )?bad\b/g, '');
  if (SEVERE.test(clause)) return 'bad';
  if (MILD.test(clause)) return 'mild';
  if (STRONG.test(clause)) return 'moderate';
  return 'mild';
}

function spotsIn(clause: string): SpotId[] {
  return SPOT_WORDS.flatMap(([re, spot]) => (re.test(clause) ? [spot] : []));
}

function areasIn(clause: string): ZoneId[] {
  return AREA_WORDS.flatMap(([re, zones]) => (re.test(clause) ? zones : []));
}

/** Feelings in a clause that aren't negated ("no pain" doesn't count). */
function feelingsIn(clause: string): Feeling[] {
  const headache = HEADACHE.exec(clause);
  const fromHeadache: Feeling[] = headache && !NEGATION.test(clause.slice(0, headache.index)) ? ['pain'] : [];
  return [...new Set([...fromHeadache, ...FEELING_WORDS.flatMap(([f, re]) => {
    const m = re.exec(clause);
    if (!m) return [];
    return NEGATION.test(clause.slice(0, m.index)) ? [] : [f];
  })])];
}

/** Split into short pieces so "ran 3 miles, my hip is sore" keeps each part separate. */
function clausesOf(text: string): string[] {
  const parts = text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .split(/(?:\.(?!\d)|[;!?\n])+|,(?!\d{3}\b)|\bbut\b|\bafter\b|\bbefore\b|\bduring\b|\bthen\b|\balso\b|\b(?:even )?though\b|\balthough\b|\bwhile\b|\bbecause\b/)
    .map((p) => p.trim())
    .filter(Boolean);
  // "my hip is sore and my neck is tight": two areas with two feelings, so split on "and" too.
  return parts.flatMap((p) => {
    const feelings = feelingsIn(p).length;
    const activity = ACTIVITY_WORDS.some(([re]) => re.test(p));
    // Also split "the run and my feet are sore" so the run still counts as a workout.
    const many = (areasIn(p).length + spotsIn(p).length > 1 && feelings > 1) || (feelings > 0 && activity);
    return many ? p.split(/\band\b/).map((s) => s.trim()).filter(Boolean) : [p];
  });
}

const RANK: Record<Level, number> = { mild: 1, moderate: 2, bad: 3 };

export function parseEntry(text: string, box: BoxKind): Found[] {
  const found: Found[] = [];
  const worked = new Set<ZoneId>();
  let intensity: Intensity | undefined;
  const feels = new Map<ZoneId, Partial<Record<Feeling, Level>>>();
  const spotFeels = new Map<SpotId, Partial<Record<Feeling, Level>>>();
  let cups = 0;
  let ml = 0;
  let bloat: 1 | 2 | 3 | 4 | 5 | undefined;

  for (const clause of clausesOf(text)) {
    // Water: "2 cups of water", "a glass of water".
    if (/\bwater\b/.test(clause)) {
      for (const m of clause.matchAll(CUPS)) {
        const n = NUMBER_WORDS[m[1]] ?? Number(m[1]);
        if (Number.isFinite(n) && n > 0) cups += n;
      }
      for (const m of clause.matchAll(BOTTLES)) {
        const n = NUMBER_WORDS[m[1]] ?? Number(m[1]);
        const big = m[2] && /big|large/.test(m[2]);
        if (Number.isFinite(n) && n > 0) ml += n * (big ? 1000 : 16.9 * ML_PER_OZ);
      }
      for (const m of clause.matchAll(AMOUNT)) {
        const n = Number(m[1]);
        const unit = m[2];
        const each = /^(oz|ounces?|fl oz)$/.test(unit) ? ML_PER_OZ : /^(ml|milliliters?)$/.test(unit) ? 1 : 1000;
        if (n > 0) ml += n * each;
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
    const spots = spotsIn(clause);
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
      for (const sp of spots) {
        const cur = spotFeels.get(sp) ?? {};
        for (const f of feelings) {
          const prev = cur[f];
          cur[f] = prev && RANK[prev] > RANK[level] ? prev : level;
        }
        spotFeels.set(sp, cur);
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
  for (const [spot, feel] of spotFeels) found.push({ kind: 'spot', spot, feel });
  if (cups > 0 || ml > 0) {
    found.push({ kind: 'water', cups: Math.min(20, Math.round(cups)), ml: Math.min(5000, Math.round(ml)) });
  }
  if (bloat) found.push({ kind: 'bloat', value: bloat });
  return found;
}
