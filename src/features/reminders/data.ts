// Reminders: connects the rules in engine.ts to the app's data layer.
import { useEffect, useMemo, useState } from 'react';
import {
  data,
  useReminderLog,
  useReminderPrefs,
  useReminders,
  useSettings,
  DEFAULT_NAG_EVERY_MIN,
  DEFAULT_NAG_MAX_TIMES,
  type Reminder,
} from '../../data';
import { syncPushPlan } from './push';
import { CHECKIN_DEFAULTS, CHECKIN_IDS, checkinReminderId, dueItems, type DueItem, type NagSettings } from './engine';

let seeding: Promise<void> | null = null;

/** Add the three default check-ins the first time, never again (fixed ids). */
export function ensureCheckins(): Promise<void> {
  seeding ??= (async () => {
    const userId = data.getUserId();
    const have = new Set((await data.listReminders()).map((r) => r.id));
    for (const id of CHECKIN_IDS) {
      const rid = checkinReminderId(userId, id);
      if (!have.has(rid)) await data.saveReminder({ id: rid, ...CHECKIN_DEFAULTS[id] });
    }
  })().catch((e) => {
    seeding = null;
    throw e;
  });
  return seeding;
}

export const markDone = (d: DueItem) => data.setReminderStatus(d.reminder.id, d.occurrence, 'done');
export const skip = (d: DueItem) => data.setReminderStatus(d.reminder.id, d.occurrence, 'skipped');
export const snooze = (d: DueItem, minutes: number) =>
  data.setReminderStatus(d.reminder.id, d.occurrence, 'snoozed', new Date(Date.now() + minutes * 60_000).toISOString());

/**
 * For other features: add a one-time check-back, e.g. Solve it's
 * "Did it work?" in 3 days. It shows under Check-backs on the Reminders tab.
 */
export function addCheckBack(c: { title: string; body?: string; link?: string; at: Date; source: string }): Promise<Reminder> {
  return data.saveReminder({
    kind: 'followup',
    title: c.title,
    body: c.body ?? '',
    link: c.link ?? '',
    schedule: { type: 'once', at: c.at.toISOString() },
    enabled: true,
    bugMe: false,
    source: c.source,
  });
}

/** The current time, refreshed every 30 seconds and when the app comes back to the front. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const id = setInterval(tick, 30_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return now;
}

/** Everything the Reminders screens need, plus what's due now. */
export function useRemindersState() {
  const stored = useReminders();
  const settings = useSettings();
  // "I'm sick" on: check-ins still show once, but don't nag (Dec 6, 2026).
  const sick = !!settings?.sickSince;
  const reminders = useMemo(
    () => (stored && sick ? stored.map((r) => (r.kind === 'checkin' ? { ...r, bugMe: false } : r)) : stored),
    [stored, sick],
  );
  const log = useReminderLog();
  const prefs = useReminderPrefs();
  const now = useNow();

  useEffect(() => {
    ensureCheckins().catch(() => {});
  }, []);

  const due = useMemo(() => (reminders && log ? dueItems(reminders, log, now) : []), [reminders, log, now]);

  // The red number on the home-screen icon, where the phone supports it.
  useEffect(() => {
    if (!reminders || !log) return;
    const nav = navigator as Navigator & { setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
    try {
      if (due.length > 0) nav.setAppBadge?.(due.length)?.catch(() => {});
      else nav.clearAppBadge?.()?.catch(() => {});
    } catch {
      // Not supported here. That's fine.
    }
  }, [due.length, reminders, log]);

  const nag: NagSettings = {
    nagEveryMin: prefs?.nagEveryMin ?? DEFAULT_NAG_EVERY_MIN,
    nagMaxTimes: prefs?.nagMaxTimes ?? DEFAULT_NAG_MAX_TIMES,
  };
  // Keep the buzz server's list current (only does anything when buzzes are on).
  useEffect(() => {
    if (reminders && log) syncPushPlan(reminders, log, nag);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reminders, log, nag.nagEveryMin, nag.nagMaxTimes]);


  // Screens get the saved reminders (so edits never save the sick-day tweak); due list and buzzes use the tweaked ones.
  return { reminders: stored, log, nag, now, due, loading: !reminders || !log };
}
