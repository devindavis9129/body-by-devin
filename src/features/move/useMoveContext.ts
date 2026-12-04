// Move tab: today's body check-ins, recent workouts, bloat, and mood, kept live.
import { useEffect, useState } from 'react';
import { data, type BodyCheckIn, type ZoneId } from '../../data';
import { daysSinceWorked } from '../bodymap';
import type { MoveContext } from './suggest';
import { BODY_PART_ZONE } from './bodyParts';

const LOOKBACK_DAYS = 30;

/** undefined while loading. */
export function useMoveContext(today: string): MoveContext | undefined {
  const [ctx, setCtx] = useState<MoveContext>();
  useEffect(() => {
    let active = true;
    const load = async () => {
      const since = new Date();
      since.setDate(since.getDate() - LOOKBACK_DAYS);
      const sinceISO = `${since.getFullYear()}-${String(since.getMonth() + 1).padStart(2, '0')}-${String(since.getDate()).padStart(2, '0')}`;
      const [checkIns, workouts, log, entries] = await Promise.all([
        data.getBodyCheckIns(today),
        data.listWorkouts(sinceISO),
        data.getDailyLog(today),
        data.listMovementEntries(),
      ]);
      const stretches = entries
        .filter((e) => e.type === 'stretch' && e.date >= sinceISO)
        .map((e) => ({ date: e.date, zones: [...new Set(e.bodyParts.map((p) => BODY_PART_ZONE[p]))] }));
      if (!active) return;
      const byZone: Partial<Record<ZoneId, BodyCheckIn>> = {};
      for (const c of checkIns) byZone[c.zone] = c;
      setCtx({
        checkIns: byZone,
        days: daysSinceWorked(workouts, today),
        bloat: log?.bloat ?? null,
        mood: log?.mood ?? null,
        stretchDays: daysSinceWorked(stretches, today),
      });
    };
    load();
    const off = data.subscribe((c) => {
      if (c === 'bodyCheckIns' || c === 'workouts' || c === 'dailyLogs' || c === 'movementEntries') load();
    });
    return () => {
      active = false;
      off();
    };
  }, [today]);
  return ctx;
}
