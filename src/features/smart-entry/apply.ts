// Smart entry: saves the things the person chose to Add.
import { data, type BodyCheckIn, type Feeling, type Level } from '../../data';
import { SPOTS, ZONES } from '../bodymap';
import { addOneCup, addWaterMl, defaultWaterSettings, fromMl, waterStore, type WaterUnit } from '../water';
import type { Found } from './parse';

const RANK: Record<Level, number> = { mild: 1, moderate: 2, bad: 3 };
const list = (zones: string[]) => zones.join(', ');

/** Short label for a found item, e.g. "Hips: sore" or "+2 cups of water". */
export function labelFor(f: Found, unit: WaterUnit = 'oz'): string {
  switch (f.kind) {
    case 'workout':
      return `Worked: ${list(f.zones.map((z) => ZONES[z]))}${f.intensity ? ` (${f.intensity})` : ''}`;
    case 'feel':
      return `${ZONES[f.zone]}: ${Object.keys(f.feel).join(', ')}`;
    case 'spot':
      return `${SPOTS[f.spot]}: ${Object.keys(f.feel).join(', ')}`;
    case 'water': {
      const parts = [
        ...(f.cups ? [`${f.cups} ${f.cups === 1 ? 'cup' : 'cups'}`] : []),
        ...(f.ml ? [`${Math.round(fromMl(f.ml, unit))} ${unit}`] : []),
      ];
      return `+${parts.join(' + ')} of water`;
    }
    case 'bloat':
      return `Bloat: ${f.value} of 5`;
  }
}

/**
 * Save the chosen items for a day. Workouts typed into Today are kept as
 * one workout per day (areas are added to it). Feelings are added to that
 * area's check-in, keeping the stronger level. Bloat goes through
 * `setBloat` so the How I feel slider updates too.
 */
/** An area or spot with pain, so the follow-up questions can be asked next. */
export type PainTarget = (Found & { kind: 'feel' }) | (Found & { kind: 'spot' });

export async function applyFound(
  items: Found[],
  date: string,
  opts: { setBloat: (v: number) => void },
): Promise<PainTarget | null> {
  for (const f of items) {
    if (f.kind === 'workout') {
      const existing = (await data.listWorkouts(date)).find((w) => w.date === date && w.source === 'text');
      await data.saveWorkout({
        key: 'text',
        date,
        zones: [...(existing?.zones ?? []), ...f.zones],
        intensity: f.intensity ?? existing?.intensity,
        source: 'text',
      });
    } else if (f.kind === 'feel') {
      const current = (await data.getBodyCheckIns(date)).find((c) => c.zone === f.zone);
      const feel = mergeFeel(current?.feel ?? {}, f.feel);
      await data.saveBodyCheckIn({
        date,
        zone: f.zone,
        fine: false,
        feel,
        followUps: current?.followUps ?? {},
        savedAt: new Date().toISOString(),
      });
    } else if (f.kind === 'spot') {
      const current = (await data.getSpotCheckIns(date)).find((c) => c.spot === f.spot);
      await data.saveSpotCheckIn({
        date,
        spot: f.spot,
        fine: false,
        feel: mergeFeel(current?.feel ?? {}, f.feel),
        followUps: current?.followUps ?? {},
        savedAt: new Date().toISOString(),
      });
    } else if (f.kind === 'water') {
      const userId = data.getUserId();
      const settings = (await waterStore.getSettings(userId)) ?? defaultWaterSettings(userId);
      for (let i = 0; i < f.cups; i++) await addOneCup(settings, date);
      if (f.ml > 0) await addWaterMl(userId, date, f.ml);
    } else {
      opts.setBloat(f.value);
    }
  }
  // Pain gets the Body Map's follow-up questions, same as tapping the area.
  const pain = items.find((f): f is PainTarget => (f.kind === 'feel' || f.kind === 'spot') && !!f.feel.pain);
  return pain ?? null;
}

function mergeFeel(current: BodyCheckIn['feel'], add: BodyCheckIn['feel']): BodyCheckIn['feel'] {
  const feel = { ...current };
  for (const [k, lvl] of Object.entries(add) as [Feeling, Level][]) {
    const prev = feel[k];
    feel[k] = prev && RANK[prev] >= RANK[lvl] ? prev : lvl;
  }
  return feel;
}
