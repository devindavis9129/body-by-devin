// Water: today's cups and settings, kept live from the data layer.
import { useMemo } from 'react';
import { data, useWaterDays, useWaterSettings } from '../../data';
import { defaultWaterSettings, emptyDay, type WaterDayRecord, type WaterSettings } from './water';

/** undefined while loading. Settings fall back to the 8 x 8 oz defaults. */
export function useWaterToday(date: string): { settings: WaterSettings; day: WaterDayRecord } | undefined {
  const days = useWaterDays();
  const saved = useWaterSettings();
  return useMemo(() => {
    if (days === undefined || saved === undefined) return undefined;
    const userId = data.getUserId();
    const settings: WaterSettings = saved
      ? { userId, unit: saved.unit, cupSize: saved.cupSize, goalCups: saved.goalCups, updatedAt: saved.updatedAt }
      : defaultWaterSettings(userId);
    const found = days.find((d) => d.date === date);
    const day: WaterDayRecord = found ? { userId, date, entries: found.entries } : emptyDay(userId, date);
    return { settings, day };
  }, [days, saved, date]);
}
