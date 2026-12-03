// Move tab: plain rules for routines (no storage, easy to test).
import type { BodyPartId, DayLevel, MovementType } from '../../data';
import { getMove, MOVES, type Move, type MoveArea, type Routine } from './library';

export interface ResolvedStep {
  /** Position in the routine version (used as the swap key). */
  index: number;
  move: Move;
  dose: string;
  /** True when a saved or one-time swap replaced the routine's move. */
  swapped: boolean;
}

export const swapKey = (routineId: string, level: DayLevel, index: number) => `${routineId}:${level}:${index}`;

/**
 * The steps to show: the routine's moves, with saved swaps (kept for next
 * time) and this session's swaps applied. A swapped-in move uses its own dose.
 */
export function resolveSteps(
  routine: Routine,
  level: DayLevel,
  saved: Record<string, string>,
  session: Record<number, string> = {},
): ResolvedStep[] {
  return routine.versions[level].steps.flatMap((step, index): ResolvedStep[] => {
    const original = getMove(step.moveId);
    const swapId = session[index] ?? saved[swapKey(routine.id, level, index)];
    const swap = swapId && swapId !== step.moveId ? getMove(swapId) : undefined;
    if (swap) return [{ index, move: swap, dose: swap.dose, swapped: true }];
    return original ? [{ index, move: original, dose: step.dose, swapped: false }] : [];
  });
}

/** Swap options for a move: same area first; or another area's moves. */
export function swapOptions(current: Move, area: MoveArea = current.area): Move[] {
  return MOVES.filter((mv) => mv.area === area && mv.id !== current.id);
}

export interface LogLine {
  type: MovementType;
  minutes: number;
  bodyParts: BodyPartId[];
}

/**
 * What "Log this" adds to Today: one Weights line for the strength moves
 * checked and one Stretch line for the stretches, minutes split by how many
 * moves each had. Lines always add up to the total.
 */
export function logLines(done: Move[], totalMinutes: number): LogLine[] {
  const total = Math.max(1, Math.round(totalMinutes));
  const groups: [MovementType, Move[]][] = [
    ['weights', done.filter((mv) => mv.kind === 'strength')],
    ['stretch', done.filter((mv) => mv.kind === 'stretch')],
  ];
  const used = groups.filter(([, moves]) => moves.length > 0);
  if (used.length === 0) return [];
  const parts = (moves: Move[]) => [...new Set(moves.flatMap((mv) => mv.parts))];
  if (used.length === 1) return [{ type: used[0][0], minutes: total, bodyParts: parts(used[0][1]) }];
  const raw = (total * used[0][1].length) / done.length;
  const rounded = total >= 10 ? Math.round(raw / 5) * 5 : Math.round(raw);
  const first = Math.min(total - 1, Math.max(1, rounded));
  return [
    { type: used[0][0], minutes: first, bodyParts: parts(used[0][1]) },
    { type: used[1][0], minutes: total - first, bodyParts: parts(used[1][1]) },
  ];
}
