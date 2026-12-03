// Smart entry: saves the things the person chose to Add.
import { data, type BodyCheckIn, type Feeling, type Level } from '../../data';
import { ZONES, openCheckIn } from '../bodymap';
import { addOneCup, defaultWaterSettings, waterStore } from '../water';
import type { Found } from './parse';

const RANK: Record<Level, number> = { mild: 1, moderate: 2, bad: 3 };
const list = (zones: string[]) => zones.join(', ');

/** Short label for a found item, e.g. "Hips: sore" or "+2 cups of water". */
export function labelFor(f: Found): string {
  switch (f.kind) {
    case 'workout':
      return `Worked: ${list(f.zones.map((z) => ZONES[z]))}${f.intensity ? ` (${f.intensity})` : ''}`;
    case 'feel':
      return `${ZONES[f.zone]}: ${Object.keys(f.feel).join(', ')}`;
    case 'water':
      return `+${f.cups} ${f.cups === 1 ? 'cup' : 'cups'} of water`;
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
export async function applyFound(
  items: Found[],
  date: string,
  opts: { setBloat: (v: number) => void; isToday: boolean },
): Promise<void> {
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
      const feel: BodyCheckIn['feel'] = { ...(current?.feel ?? {}) };
      for (const [k, lvl] of Object.entries(f.feel) as [Feeling, Level][]) {
        const prev = feel[k];
        feel[k] = prev && RANK[prev] >= RANK[lvl] ? prev : lvl;
      }
      await data.saveBodyCheckIn({
        date,
        zone: f.zone,
        fine: false,
        feel,
        followUps: current?.followUps ?? {},
        savedAt: new Date().toISOString(),
      });
    } else if (f.kind === 'water') {
      const userId = data.getUserId();
      const settings = (await waterStore.getSettings(userId)) ?? defaultWaterSettings(userId);
      for (let i = 0; i < Math.round(f.cups); i++) await addOneCup(settings, date);
    } else {
      opts.setBloat(f.value);
    }
  }
  // Pain gets the Body Map's follow-up questions, same as tapping the area.
  const pain = items.find((f) => f.kind === 'feel' && f.feel.pain);
  if (pain && pain.kind === 'feel' && opts.isToday) openCheckIn(pain.zone);
}
