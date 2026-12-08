// Loads everything Worth noticing needs and runs findInsights(). undefined while loading.
import { useMemo } from 'react';
import {
  useDailyLogs,
  useMealEntries,
  useMindSessions,
  useMovementEntries,
  useRunSessions,
  useWaterDays,
  useWaterSettings,
  useSettings,
} from '../../data';
import { todayISO } from '../../lib/dates';
import { isGoalOn, PLANNED_GOAL_IDS, useGoals } from '../goals';
import { toMl } from '../water/water';
import { findInsights, type Insight } from './insights';

export function useInsights(): Insight[] | undefined {
  const logs = useDailyLogs();
  const meals = useMealEntries();
  const movement = useMovementEntries();
  const runs = useRunSessions();
  const water = useWaterDays();
  const waterSettings = useWaterSettings();
  const mind = useMindSessions();
  const goals = useGoals();
  const settings = useSettings();
  const today = todayISO();

  return useMemo(() => {
    if (!logs || !meals || !movement || !runs || !water || waterSettings === undefined || !mind || goals === undefined) {
      return undefined;
    }
    const waterOn = isGoalOn(goals, PLANNED_GOAL_IDS.water) || water.some((w) => w.entries.length > 0);
    const s = waterSettings ?? { unit: 'oz' as const, cupSize: 8, goalCups: 8 };
    return findInsights(
      {
        logs,
        meals,
        movement,
        runs,
        water,
        waterGoalMl: waterOn ? toMl(s.cupSize, s.unit) * s.goalCups : null,
        mind,
        movementTracked: isGoalOn(goals, PLANNED_GOAL_IDS.moveMore) || movement.length > 0,
        chronicSpots: isGoalOn(goals, PLANNED_GOAL_IDS.chronicPain) || logs.some((l) => Object.keys(l.chronic ?? {}).length) ? (settings?.chronicSpots ?? []) : [],
        sleepTarget: isGoalOn(goals, PLANNED_GOAL_IDS.sleep) ? (settings?.sleepTargetHours ?? 7) : null,
      },
      today,
    );
  }, [logs, meals, movement, runs, water, waterSettings, mind, goals, settings, today]);
}
