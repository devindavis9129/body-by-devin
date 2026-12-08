// Move tab: today's body check-ins, recent workouts, bloat, and mood, kept live.
import { useEffect, useState } from 'react';
import { adjustForSick, sickDates } from '../sick/sick';
import { data, type BodyCheckIn, type ZoneId } from '../../data';
import { daysSinceWorked } from '../bodymap';
import { SPOT_ZONE, type MoveContext } from './suggest';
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
      const [checkIns, workouts, log, entries, logs, settings] = await Promise.all([
        data.getBodyCheckIns(today),
        data.listWorkouts(sinceISO),
        data.getDailyLog(today),
        data.listMovementEntries(),
        data.listDailyLogs(),
        data.getSettings(),
      ]);
      const sickSet = sickDates(logs);
      const stretches = entries
        .filter((e) => e.type === 'stretch' && e.date >= sinceISO)
        .map((e) => ({ date: e.date, zones: [...new Set(e.bodyParts.map((p) => BODY_PART_ZONE[p]))] }));
      if (!active) return;
      const byZone: Partial<Record<ZoneId, BodyCheckIn>> = {};
      for (const c of checkIns) byZone[c.zone] = c;
      setCtx({
        checkIns: byZone,
        // Sick days don't count toward "it's been a while" (Dec 6, 2026).
        days: adjustForSick(daysSinceWorked(workouts, today), today, sickSet),
        bloat: log?.bloat ?? null,
        mood: log?.mood ?? null,
        stretchDays: adjustForSick(daysSinceWorked(stretches, today), today, sickSet),
        sick: !!log?.sick || !!settings.sickSince,
        chronic: (settings.chronicSpots ?? [])
          .filter((sp) => SPOT_ZONE[sp.id])
          .map((sp) => ({ zone: SPOT_ZONE[sp.id], label: sp.label, pain: log?.chronic?.[sp.id]?.pain ?? null, flare: !!log?.chronic?.[sp.id]?.flare })),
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
