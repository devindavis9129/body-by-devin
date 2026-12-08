import { useCallback, useEffect, useMemo, useState } from 'react';
import { bodyMapStore, type BodyMapStore } from './data';
import { adjustForSick } from '../sick/sick';
import { SAMPLE_DAYS, daysSinceWorked, localDay, stretchStatus, todaysFocus, zoneStatus, ZONE_IDS, type StretchStatus } from './logic';
import type { BodyCheckIn, SpotCheckIn, SpotId, ZoneId, ZoneStatus } from './types';

const LOOKBACK_DAYS = 30;

export function useBodyMap(userId: string, opts: { store?: BodyMapStore; sample?: boolean } = {}) {
  const store = opts.store ?? bodyMapStore;
  const [today, setToday] = useState(localDay());
  const [checkIns, setCheckIns] = useState<Partial<Record<ZoneId, BodyCheckIn>>>({});
  const [days, setDays] = useState<Record<ZoneId, number | null>>(() => daysSinceWorked([]));
  const [stretchDays, setStretchDays] = useState<Record<ZoneId, number | null>>(() => daysSinceWorked([]));
  const [spots, setSpots] = useState<SpotCheckIn[]>([]);
  const [loading, setLoading] = useState(true);
  const [usingSample, setUsingSample] = useState(!!opts.sample);

  // Roll over to a new day if the app stays open past midnight.
  useEffect(() => {
    const t = setInterval(() => setToday(localDay()), 60_000);
    return () => clearInterval(t);
  }, []);

  const load = useCallback(async () => {
    const since = new Date(); since.setDate(since.getDate() - LOOKBACK_DAYS);
    const [ci, wk, sp, st, sick] = await Promise.all([
      store.getCheckIns(userId, today).catch(() => []),
      store.getWorkouts(userId, localDay(since)).catch(() => []),
      store.getSpotCheckIns?.(userId, today).catch(() => []) ?? Promise.resolve([]),
      store.getStretches?.(userId, localDay(since)).catch(() => []) ?? Promise.resolve([]),
      store.getSickDates?.(userId).catch(() => new Set<string>()) ?? Promise.resolve(new Set<string>()),
    ]);
    setSpots(sp.filter((s) => s.fine || Object.keys(s.feel).length > 0));
    setCheckIns(Object.fromEntries(ci.map(c => [c.zone, c])));
    // Sample colors only until the first real workout is logged.
    const sample = !!opts.sample && wk.length === 0;
    setUsingSample(sample);
    // Sick days don't count toward "neglected" or "needs a stretch" (Dec 6, 2026).
    setDays(sample ? SAMPLE_DAYS : adjustForSick(daysSinceWorked(wk, today), today, sick));
    setStretchDays(adjustForSick(daysSinceWorked(st, today), today, sick));
    setLoading(false);
  }, [store, userId, today, opts.sample]);

  useEffect(() => { void load(); }, [load]);
  // Reload when check-ins or workouts are saved from elsewhere in the app.
  useEffect(() => store.subscribe?.(() => { void load(); }), [store, load]);

  const save = useCallback(async (zone: ZoneId, draft: Pick<BodyCheckIn, 'fine' | 'feel' | 'followUps' | 'parts'>) => {
    const saved = await store.saveCheckIn(userId, {
      date: today, zone, fine: draft.fine, feel: draft.feel, followUps: draft.followUps, parts: draft.parts,
      savedAt: new Date().toISOString(),
    });
    setCheckIns(prev => ({ ...prev, [zone]: saved }));
  }, [store, userId, today]);

  const saveSpot = useCallback(async (spot: SpotId, draft: Pick<BodyCheckIn, 'fine' | 'feel' | 'followUps' | 'parts'>) => {
    await store.saveSpotCheckIn?.(userId, {
      date: today, spot, fine: draft.fine, feel: draft.feel, followUps: draft.followUps, parts: draft.parts,
      savedAt: new Date().toISOString(),
    });
    await load();
  }, [store, userId, today, load]);

  const statuses = useMemo(
    () => Object.fromEntries(ZONE_IDS.map(z => [z, zoneStatus(days[z], checkIns[z])])) as Record<ZoneId, ZoneStatus>,
    [days, checkIns],
  );
  /** Stretched layer. Feeling off (red) still wins, same as the worked layer. */
  const stretchStatuses = useMemo(
    () =>
      Object.fromEntries(
        ZONE_IDS.map((z) => [z, zoneStatus(null, checkIns[z]) === 'hurt' ? 'hurt' : stretchStatus(stretchDays[z])]),
      ) as Record<ZoneId, StretchStatus | 'hurt'>,
    [stretchDays, checkIns],
  );
  const focus = useMemo(() => todaysFocus(days, checkIns, stretchDays), [days, checkIns, stretchDays]);

  return { loading, usingSample, days, stretchDays, checkIns, spots, statuses, stretchStatuses, focus, save, saveSpot, reload: load };
}
