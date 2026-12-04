// Workout builder: turns goals, time, level, and equipment into a workout
// from the move library. Plain rules, no storage, easy to test.
import type { BodyPartId, DayLevel, WorkoutEquipment } from '../../data';
import { BODY_PART_LABELS } from './bodyParts';
import { MOVES, getMove, type Move, type MoveArea, type Step } from './library';

export type QuickGoal = 'posture' | 'low-back' | 'gentle' | 'full-body';

export type Goal =
  | { kind: 'strength'; parts: BodyPartId[] }
  | { kind: 'loosen'; parts: BodyPartId[] }
  | { kind: QuickGoal };

export const MAX_GOALS = 3;
export const TIME_OPTIONS = [10, 20, 30, 45] as const;

export const QUICK_GOALS: { kind: QuickGoal; label: string; hint: string }[] = [
  { kind: 'posture', label: 'Posture reset', hint: 'Upper back, shoulders, neck' },
  { kind: 'low-back', label: 'Low back relief', hint: 'Core, glutes, gentle stretches' },
  { kind: 'gentle', label: 'Gentle day', hint: 'Easy stretches only' },
  { kind: 'full-body', label: 'Full body', hint: 'A bit of everything' },
];

export interface BuildInput {
  goals: Goal[];
  minutes: number;
  level: DayLevel;
  /** No equipment is always allowed. */
  equipment: WorkoutEquipment[];
  /** Body parts to leave out (they hurt today). */
  avoid?: BodyPartId[];
  /** Change it for a different mix (Shuffle). */
  seed: number;
}

export interface BuiltWorkout {
  name: string;
  level: DayLevel;
  minutes: number;
  steps: Step[];
  /** Goal body parts nothing could be found for (equipment, level, or avoided). */
  missing: BodyPartId[];
}

/** Rough minutes per move, used to fill the time you picked. */
export function moveMinutes(mv: Move): number {
  return mv.kind === 'stretch' ? 2 : 4;
}

/** About how long a list of steps takes, rounded to 5 minutes. */
export function estimateMinutes(steps: Step[]): number {
  const raw = steps.reduce((sum, st) => sum + (getMove(st.moveId) ? moveMinutes(getMove(st.moveId)!) : 0), 0);
  return Math.max(5, Math.round(raw / 5) * 5);
}

/** Small seeded random numbers, so the same seed builds the same workout. */
function rng(seed: number) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A pool of moves the builder takes turns pulling from. */
interface Bucket {
  /** Moves that fit, best first. */
  pick: (ok: (mv: Move) => boolean) => Move[];
  /** The goal part this bucket serves (for "missing"). */
  part?: BodyPartId;
}

const byPart = (kind: Move['kind'], part: BodyPartId): Bucket => ({
  part,
  pick: (ok) =>
    MOVES.filter((mv) => mv.kind === kind && mv.parts.includes(part) && ok(mv))
      // Moves where this part is the main target come first.
      .sort((a, b) => a.parts.indexOf(part) - b.parts.indexOf(part)),
});

const byArea = (kind: Move['kind'], area: MoveArea): Bucket => ({
  pick: (ok) => MOVES.filter((mv) => mv.kind === kind && mv.area === area && ok(mv)),
});

const QUICK_BUCKETS: Record<QuickGoal, Bucket[]> = {
  posture: [
    byArea('strength', 'upper-back'),
    byArea('stretch', 'chest'),
    byArea('strength', 'shoulders'),
    byPart('strength', 'neck'),
    byArea('stretch', 'upper-back'),
  ],
  'low-back': [
    byArea('stretch', 'lower-back'),
    byArea('strength', 'core'),
    byArea('strength', 'glutes'),
    byArea('stretch', 'hips'),
    byArea('strength', 'lower-back'),
  ],
  gentle: [
    byArea('stretch', 'hips'),
    byArea('stretch', 'shoulders'),
    byArea('stretch', 'lower-back'),
    byArea('stretch', 'legs'),
    byArea('stretch', 'upper-back'),
    byArea('stretch', 'neck'),
  ],
  'full-body': [
    byArea('strength', 'legs'),
    byArea('strength', 'upper-back'),
    byArea('strength', 'chest'),
    byArea('strength', 'glutes'),
    byArea('strength', 'core'),
    byArea('strength', 'shoulders'),
  ],
};

function bucketsFor(goal: Goal): Bucket[] {
  if (goal.kind === 'strength') return goal.parts.map((p) => byPart('strength', p));
  if (goal.kind === 'loosen') return goal.parts.map((p) => byPart('stretch', p));
  return QUICK_BUCKETS[goal.kind];
}

/** Name from the goals: "Strength: Glutes, Biceps + Posture reset". */
export function workoutName(goals: Goal[]): string {
  if (goals.length === 0) return 'Full body';
  const parts = (ps: BodyPartId[]) =>
    ps.length <= 2 ? ps.map((p) => BODY_PART_LABELS[p]).join(', ') : `${BODY_PART_LABELS[ps[0]]}, ${BODY_PART_LABELS[ps[1]]} +${ps.length - 2}`;
  return goals
    .map((g) =>
      g.kind === 'strength'
        ? `Strength: ${parts(g.parts)}`
        : g.kind === 'loosen'
          ? `Loosen up: ${parts(g.parts)}`
          : QUICK_GOALS.find((q) => q.kind === g.kind)!.label,
    )
    .join(' + ');
}

/**
 * Build a workout: loosen up first, the main work in the middle (taking turns
 * between goals and body parts), and stretches to finish. Only moves that
 * fit the equipment and level are used, and nothing touches avoided parts.
 */
export function buildWorkout(input: BuildInput): BuiltWorkout {
  const rand = rng(input.seed);
  const goals = (input.goals.length ? input.goals : [{ kind: 'full-body' } as Goal]).slice(0, MAX_GOALS);
  const gentle = goals.some((g) => g.kind === 'gentle');
  const avoid = new Set(input.avoid ?? []);
  const used = new Set<string>();
  const ok = (mv: Move) =>
    !used.has(mv.id) &&
    (mv.equipment === 'none' || input.equipment.includes(mv.equipment)) &&
    mv.difficulty <= (gentle ? 0 : input.level) &&
    (!gentle || mv.kind === 'stretch') &&
    !mv.parts.some((p) => avoid.has(p));

  /** Pick one of the first few that fit, at random. */
  const take = (candidates: Move[]): Move | undefined => {
    if (candidates.length === 0) return undefined;
    // On a ceiling day, lean toward the harder options.
    const ranked = input.level === 2 ? [...candidates].sort((a, b) => b.difficulty - a.difficulty) : candidates;
    const mv = ranked[Math.floor(rand() * Math.min(3, ranked.length))];
    used.add(mv.id);
    return mv;
  };

  const target = Math.max(5, input.minutes);
  const ends = target >= 30 ? 2 : 1;
  const buckets = goals.map(bucketsFor);
  const goalParts = new Set(goals.flatMap((g) => ('parts' in g ? g.parts : [])));

  // Main work: take turns across goals, then across each goal's buckets.
  const main: Move[] = [];
  const order: Bucket[] = [];
  const longest = Math.max(...buckets.map((b) => b.length));
  for (let i = 0; i < longest; i++) for (const b of buckets) if (b[i]) order.push(b[i]);
  const filled = new Set<BodyPartId>();
  const budget = target - ends * 2 * 2; // leave room for warm-up and finish
  let minutes = 0;
  for (let round = 0; round < 4 && minutes < budget; round++) {
    let progress = false;
    for (const bucket of order) {
      if (minutes >= budget && main.length > 0) break;
      const mv = take(bucket.pick(ok));
      if (!mv) continue;
      main.push(mv);
      minutes += moveMinutes(mv);
      if (bucket.part) filled.add(bucket.part);
      progress = true;
    }
    if (!progress) break;
  }

  // Warm-up and finish: easy stretches for the same body parts when there are some.
  const touched = new Set<BodyPartId>([...goalParts, ...main.flatMap((mv) => mv.parts)]);
  const stretchFor = () =>
    take(
      MOVES.filter((mv) => mv.kind === 'stretch' && mv.difficulty === 0 && ok(mv)).sort(
        (a, b) => overlap(b, touched) - overlap(a, touched),
      ),
    );
  const warmUp: Move[] = [];
  const finish: Move[] = [];
  const mainIsStretching = main.every((mv) => mv.kind === 'stretch');
  if (!mainIsStretching) {
    for (let i = 0; i < ends; i++) {
      const w = stretchFor();
      if (w) warmUp.push(w);
      const f = stretchFor();
      if (f) finish.push(f);
    }
  }

  const steps = [...warmUp, ...main, ...finish].map((mv) => ({ moveId: mv.id, dose: mv.dose }));
  return {
    name: workoutName(input.goals),
    level: input.level,
    minutes: estimateMinutes(steps),
    steps,
    missing: [...goalParts].filter((p) => !filled.has(p)),
  };
}

function overlap(mv: Move, parts: Set<BodyPartId>): number {
  return mv.parts.filter((p) => parts.has(p)).length;
}

/** A seed for a date, so today's suggestion stays the same until you shuffle. */
export function seedFor(date: string, extra = 0): number {
  let h = 2166136261;
  for (const ch of date) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0) + extra;
}
