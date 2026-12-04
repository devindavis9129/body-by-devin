// Data for the Ride it out skills (kept apart from the screens so they're easy to test).
// Designs: claude/mind-skill-stop.md, -tipp.md, -accepts.md, -radical-acceptance.md, -urge-surfing.md (project).

// ---------- STOP ----------
export const STOP_WANTS = ['Yell', "Say something I'll regret", 'Text them', 'Leave', 'Shut down', 'Use', 'Quit', 'Hide'];
export const STOP_MOVES = [
  { id: 'walk', label: 'Walk away for now' },
  { id: 'later', label: 'Say it calmly later' },
  { id: 'now', label: 'Handle it now, calmly' },
  { id: 'calm', label: 'Do a calm-down skill' },
  { id: 'reach', label: 'Reach out to someone' },
];

// ---------- TIPP ----------
export type TippId = 'temp' | 'ex' | 'pace' | 'pmr';
export const TIPPS: { id: TippId; name: string; sub: string }[] = [
  { id: 'temp', name: 'Temperature', sub: 'Cold water on your face, 30 seconds' },
  { id: 'ex', name: 'Intense exercise', sub: 'A hard burst, 1 to 2 minutes' },
  { id: 'pace', name: 'Paced breathing', sub: 'Slow breathing, 1 to 2 minutes' },
  { id: 'pmr', name: 'Paired muscle relaxation', sub: 'Tense and let go, about 1 minute' },
];
export const TIPP_CAUTION =
  'Heart condition, slow heart rate, heart meds, or an eating disorder? Check with your doctor before using cold water or hard exercise. Paced breathing and muscle relaxation are fine.';
export const EXERCISES = ['Jumping jacks', 'Fast stairs', 'Fast walk', 'Running in place'];
export const PMR_AREAS: [string, string][] = [
  ['Hands', 'Make tight fists.'],
  ['Shoulders', 'Shrug them up to your ears.'],
  ['Face', 'Scrunch your whole face.'],
  ['Legs', 'Press your feet down and tighten your thighs.'],
];

// ---------- ACCEPTS ----------
export type AcceptsId = 'act' | 'con' | 'com' | 'emo' | 'push' | 'tho' | 'sen';
export const ACCEPTS: { id: AcceptsId; letter: string; name: string }[] = [
  { id: 'act', letter: 'A', name: 'Activities' },
  { id: 'con', letter: 'C', name: 'Contributing' },
  { id: 'com', letter: 'C', name: 'Comparisons' },
  { id: 'emo', letter: 'E', name: 'Emotions' },
  { id: 'push', letter: 'P', name: 'Pushing away' },
  { id: 'tho', letter: 'T', name: 'Thoughts' },
  { id: 'sen', letter: 'S', name: 'Sensations' },
];
export const ACTIVITIES = ['Go for a walk', 'Take a shower', 'Clean one small thing', 'Play a game', 'Cook something', 'Step outside'];
export const KIND_TEXTS = [
  "Thinking of you. Hope your day's going okay.",
  "Random reminder that you're one of my favorite people.",
  'Saw something today that made me think of you.',
  'Hey, how are you really doing?',
];
export const HELPFUL_ACTS = ['Help with something small', 'Do a small favor', 'Check on a neighbor or a pet'];
export const EMOTION_PICKS = ['Watch something funny', 'Put on an upbeat song', 'Comfort show', 'Look at old photos', 'Cute animal videos'];
/** Strong, not painful. No ice in hand, rubber bands, or sour candy (decided Dec 4; see mind-skill-accepts.md). */
export const SENSATIONS = [
  'Cold drink',
  'Cold water on your hands',
  'Peppermint oil or a strong scent',
  'Hot shower',
  'Music up loud',
  'Heavy blanket',
  'Something rough or bumpy to hold',
];
export const NAME_TEN = ['animals', 'foods', 'cities', 'movies', 'songs', 'sports teams', 'things in your kitchen', 'colors'];
export const SHELF_UNTIL = ['20 min', '1 hour', 'Tonight', 'Tomorrow'];

// ---------- Radical acceptance ----------
export const RA_WHAT = ['Something that happened', 'Something about me', 'Something about someone else', "Something I can't control", 'Someone is hurting me'];
export const RA_HURT = 'Someone is hurting me';
export const RA_STATEMENTS = [
  "This happened. I can't change the past.",
  'It is what it is, even if I hate it.',
  "I don't have to like it to accept it.",
  'Fighting this is keeping me stuck.',
];

// ---------- Urge surfing ----------
export const URGE_TYPES = ['Drink', 'Use', 'Smoke or vape', 'Eat when not hungry', 'Scroll', 'Spend', 'Gamble', "Text someone I shouldn't", 'Lash out', 'Hurt myself', 'Other'];
export const URGE_HURT = 'Hurt myself';
export const URGE_SPOTS = ['Chest', 'Stomach', 'Throat', 'Mouth', 'Hands', 'Head'];
export const URGE_FEELS = ['Tight', 'Hot', 'Buzzing', 'Heavy', 'Pulling', 'Restless'];

export interface WavePoint {
  /** Seconds since riding started. */
  t: number;
  /** 0 to 10. */
  v: number;
}

/** Color for a 0 to 10 urge rating: calm lavender up through warm coral. */
export function rateColor(n: number): string {
  return ['#c6b6ea', '#a9c79a', '#d6c27a', '#e6a578', '#f08c75'][Math.min(4, Math.floor(n / 2.2))];
}

/**
 * Offer a distraction (ACCEPTS) when the urge is 8 or more, or still at or above
 * where it started after a few check-ins (Devin, Dec 4).
 */
export function offerDistraction(pts: WavePoint[]): boolean {
  if (!pts.length) return false;
  const last = pts[pts.length - 1];
  return last.v >= 8 || (pts.length >= 3 && last.v >= pts[0].v);
}

/** Smooth SVG path for the wave. Returns the line and the filled area under it. */
export function wavePath(pts: WavePoint[], w = 300, h = 140): { line: string; area: string; x: (t: number) => number; y: (v: number) => number } {
  const tMax = Math.max(60, pts.length ? pts[pts.length - 1].t : 0);
  const x = (t: number) => 12 + ((w - 24) * t) / tMax;
  const y = (v: number) => h - 14 - ((h - 28) * v) / 10;
  if (!pts.length) return { line: '', area: '', x, y };
  let line = `M${x(pts[0].t).toFixed(1)},${y(pts[0].v).toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const mx = ((x(a.t) + x(b.t)) / 2).toFixed(1);
    line += ` C${mx},${y(a.v).toFixed(1)} ${mx},${y(b.v).toFixed(1)} ${x(b.t).toFixed(1)},${y(b.v).toFixed(1)}`;
  }
  const area = `${line} L${x(pts[pts.length - 1].t).toFixed(1)},${h - 14} L${x(pts[0].t).toFixed(1)},${h - 14} Z`;
  return { line, area, x, y };
}
