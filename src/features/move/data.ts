// Movement: connects the card (and later the Move library) to the shared data layer.
import { data, type MovementEntry } from '../../data';
import { totalMinutes, withCustomPick, workedZones } from './movement';

/** The Body Map workout this feature keeps up to date (one per day). */
const WORKOUT_KEY = 'movement';

let queue: Promise<unknown> = Promise.resolve();
/** Run saves one at a time so fast taps never step on each other. */
function inOrder<T>(job: () => Promise<T>): Promise<T> {
  const run = queue.then(job);
  queue = run.catch(() => {});
  return run;
}

/**
 * After a day's entries change: tell the Body Map which zones were worked,
 * and keep the day's total minutes on the daily log (History shows it).
 */
async function syncDay(date: string): Promise<void> {
  const day = (await data.listMovementEntries()).filter((e) => e.date === date);
  const zones = workedZones(day);
  if (zones.length > 0) {
    await data.saveWorkout({ key: WORKOUT_KEY, date, zones, source: 'movement' });
  } else {
    await data.deleteWorkout(date, WORKOUT_KEY);
  }
  await data.saveDailyLog(date, { movementMinutes: day.length > 0 ? totalMinutes(day) : null });
}

export type NewMovement = Pick<MovementEntry, 'date' | 'type' | 'activity' | 'minutes' | 'bodyParts'> & {
  /** Set by the Move library when logging one of its items. */
  moveId?: string;
};

/**
 * Log one movement. The Today card and the Move library both use this.
 * Entries with a moveId are marked as coming from the Move library.
 */
export function logMovement(entry: NewMovement): Promise<MovementEntry> {
  return inOrder(async () => {
    const saved = await data.addMovementEntry({
      ...entry,
      activity: entry.type === 'cardio' ? entry.activity : '',
      bodyParts: entry.type === 'cardio' ? [] : entry.bodyParts,
      source: entry.moveId ? 'move' : 'today',
    });
    await syncDay(saved.date);
    return saved;
  });
}

export function removeMovement(entry: Pick<MovementEntry, 'id' | 'date'>): Promise<void> {
  return inOrder(async () => {
    await data.deleteMovementEntry(entry.id);
    await syncDay(entry.date);
  });
}

/** Save a name typed through Other as a cardio pick for next time. */
export function addCustomCardio(name: string): Promise<void> {
  return inOrder(async () => {
    const current = (await data.getMovementPrefs())?.customCardio ?? [];
    const next = withCustomPick(current, name);
    if (next !== current) await data.saveMovementPrefs({ customCardio: next });
  });
}

// ---------- Move tab ----------

/** Remember the day level picked on the Move tab for one date. */
export function saveDayLevel(date: string, level: import('../../data').DayLevel): Promise<void> {
  return inOrder(async () => {
    await data.saveMovementPrefs({ dayLevel: { date, level } });
  });
}

/** Keep a routine swap for next time (moveId), or go back to the original (null). */
export function saveSwap(key: string, moveId: string | null): Promise<void> {
  return inOrder(async () => {
    const swaps = { ...((await data.getMovementPrefs())?.routineSwaps ?? {}) };
    if (moveId) swaps[key] = moveId;
    else delete swaps[key];
    await data.saveMovementPrefs({ routineSwaps: swaps });
  });
}

/** Drop the original routine (all its saved swaps for one level). */
export function resetSwaps(prefix: string): Promise<void> {
  return inOrder(async () => {
    const swaps = { ...((await data.getMovementPrefs())?.routineSwaps ?? {}) };
    for (const k of Object.keys(swaps)) if (k.startsWith(prefix)) delete swaps[k];
    await data.saveMovementPrefs({ routineSwaps: swaps });
  });
}
