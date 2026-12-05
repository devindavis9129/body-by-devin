// Reminders: the rules. Pure functions only (no storage, no React), so they're easy to test
// and the same rules can run on a push server later.
import type { Reminder, ReminderLogEntry, ReminderInput } from '../../data';
import { toISODate } from '../../lib/dates';

export interface NagSettings {
  nagEveryMin: number;
  /** Total nudges, counting the first one. */
  nagMaxTimes: number;
}

/** One reminder that's due right now. */
export interface DueItem {
  reminder: Reminder;
  /** The local date for daily reminders, "once" for one-time ones. */
  occurrence: string;
  dueAt: Date;
}

export type CheckinId = 'morning' | 'noon' | 'evening';
export const CHECKIN_IDS: CheckinId[] = ['morning', 'noon', 'evening'];
export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
export const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** Check-in ids are fixed, so the defaults are only ever added once. */
export const checkinReminderId = (userId: string, id: CheckinId) => `${userId}:checkin:${id}`;

/** The three check-ins everyone starts with. Times and days are theirs to change. */
export const CHECKIN_DEFAULTS: Record<CheckinId, Omit<ReminderInput, 'id'>> = {
  morning: {
    kind: 'checkin',
    title: 'Morning plan',
    body: 'Check in and plan your day.',
    link: '/today',
    schedule: { type: 'daily', time: '06:30', days: ALL_DAYS },
    enabled: true,
    bugMe: true,
    source: 'checkin:morning',
  },
  noon: {
    kind: 'checkin',
    title: 'Noon nudge',
    body: 'Quick reset: lunch, water, a little movement.',
    link: '/today',
    schedule: { type: 'daily', time: '12:00', days: ALL_DAYS },
    enabled: true,
    bugMe: true,
    source: 'checkin:noon',
  },
  evening: {
    kind: 'checkin',
    title: 'Evening wrap-up',
    body: "How'd today go? Log it and let it go.",
    link: '/today',
    schedule: { type: 'daily', time: '17:00', days: ALL_DAYS },
    enabled: true,
    bugMe: true,
    source: 'checkin:evening',
  },
};

/** "06:30" to a Date on the given local day. */
export function atTime(day: Date, hm: string): Date {
  const [h, m] = hm.split(':').map(Number);
  const d = new Date(day);
  d.setHours(h, m, 0, 0);
  return d;
}

/** "17:00" to "5:00 PM" in the phone's own style. */
export function formatTime(hm: string): string {
  return atTime(new Date(2026, 0, 1), hm).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

/** Days as words: "Every day", "Weekdays", "Weekends", or "Mon, Wed, Fri". */
export function formatDays(days: number[]): string {
  const set = [...new Set(days)].sort();
  if (set.length === 7) return 'Every day';
  if (set.join() === '1,2,3,4,5') return 'Weekdays';
  if (set.join() === '0,6') return 'Weekends';
  if (set.length === 0) return 'No days picked';
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return set.map((d) => names[d]).join(', ');
}

const logKey = (reminderId: string, occurrence: string) => `${reminderId}|${occurrence}`;

export function logMap(log: ReminderLogEntry[]): Map<string, ReminderLogEntry> {
  return new Map(log.map((e) => [logKey(e.reminderId, e.occurrence), e]));
}

/** When this reminder's go for `day` is due, or null if it doesn't run that day. */
export function dueAtOn(r: Reminder, day: Date): { occurrence: string; dueAt: Date } | null {
  if (r.schedule.type === 'once') return null;
  if (!r.schedule.days.includes(day.getDay())) return null;
  return { occurrence: toISODate(day), dueAt: atTime(day, r.schedule.time) };
}

/**
 * What's due right now. Daily reminders only count for today, so a missed
 * morning check-in doesn't pile up. One-time reminders stay until they're
 * marked done or dismissed. Snoozed ones come back when the snooze is up.
 */
export function dueItems(reminders: Reminder[], log: ReminderLogEntry[], now: Date): DueItem[] {
  const seen = logMap(log);
  const out: DueItem[] = [];
  for (const r of reminders) {
    if (!r.enabled) continue;
    let go: { occurrence: string; dueAt: Date } | null;
    if (r.schedule.type === 'once') {
      const at = new Date(r.schedule.at);
      go = Number.isNaN(at.getTime()) ? null : { occurrence: 'once', dueAt: at };
    } else {
      go = dueAtOn(r, now);
    }
    if (!go || now < go.dueAt) continue;
    const entry = seen.get(logKey(r.id, go.occurrence));
    if (entry?.status === 'done' || entry?.status === 'skipped') continue;
    if (entry?.status === 'snoozed' && entry.snoozeUntil && new Date(entry.snoozeUntil) > now) continue;
    out.push({ reminder: r, occurrence: go.occurrence, dueAt: go.dueAt });
  }
  return out.sort((a, b) => a.dueAt.getTime() - b.dueAt.getTime());
}

/** The times to nudge for one go, starting at `start`. Just one nudge if "Bug me" is off. */
export function nudgeTimes(start: Date, bugMe: boolean, nag: NagSettings): Date[] {
  const count = bugMe ? Math.max(1, nag.nagMaxTimes) : 1;
  return Array.from({ length: count }, (_, i) => new Date(start.getTime() + i * nag.nagEveryMin * 60_000));
}

/** A nudge the phone should get. The push server (step 2) sends these. */
export interface PlannedNudge {
  at: Date;
  reminderId: string;
  occurrence: string;
  title: string;
  body: string;
  link: string;
}

/**
 * Every nudge coming up between `now` and `now + hours`, for the push server.
 * Skips anything done, dismissed, or turned off. Snoozed ones restart at the snooze time.
 */
export function plannedNudges(
  reminders: Reminder[],
  log: ReminderLogEntry[],
  nag: NagSettings,
  now: Date,
  hours = 24,
): PlannedNudge[] {
  const seen = logMap(log);
  const end = new Date(now.getTime() + hours * 3_600_000);
  const out: PlannedNudge[] = [];
  for (const r of reminders) {
    if (!r.enabled) continue;
    const goes: { occurrence: string; dueAt: Date }[] = [];
    if (r.schedule.type === 'once') {
      const at = new Date(r.schedule.at);
      if (!Number.isNaN(at.getTime())) goes.push({ occurrence: 'once', dueAt: at });
    } else {
      for (let i = 0; i * 24 <= hours + 24; i++) {
        const day = new Date(now);
        day.setDate(day.getDate() + i);
        const go = dueAtOn(r, day);
        if (go) goes.push(go);
      }
    }
    for (const go of goes) {
      const entry = seen.get(logKey(r.id, go.occurrence));
      if (entry?.status === 'done' || entry?.status === 'skipped') continue;
      const start = entry?.status === 'snoozed' && entry.snoozeUntil ? new Date(entry.snoozeUntil) : go.dueAt;
      for (const at of nudgeTimes(start, r.bugMe, nag)) {
        // Daily nudges stop at midnight; tomorrow is a fresh go.
        if (r.schedule.type === 'daily' && toISODate(at) !== go.occurrence) continue;
        if (at > now && at <= end) {
          out.push({ at, reminderId: r.id, occurrence: go.occurrence, title: r.title, body: r.body, link: r.link });
        }
      }
    }
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}

/** Where today's go of a daily reminder stands, for the list. */
export type DayState = { kind: 'off' } | { kind: 'not-today' } | { kind: 'later'; at: Date } | { kind: 'due' } | { kind: 'snoozed'; until: Date } | { kind: 'done'; at: Date } | { kind: 'skipped' };

export function todayState(r: Reminder, log: ReminderLogEntry[], now: Date): DayState {
  if (!r.enabled) return { kind: 'off' };
  const go = r.schedule.type === 'once'
    ? { occurrence: 'once', dueAt: new Date(r.schedule.at) }
    : dueAtOn(r, now);
  if (!go) return { kind: 'not-today' };
  const entry = logMap(log).get(logKey(r.id, go.occurrence));
  if (entry?.status === 'done') return { kind: 'done', at: new Date(entry.updatedAt) };
  if (entry?.status === 'skipped') return { kind: 'skipped' };
  if (entry?.status === 'snoozed' && entry.snoozeUntil && new Date(entry.snoozeUntil) > now) {
    return { kind: 'snoozed', until: new Date(entry.snoozeUntil) };
  }
  return now < go.dueAt ? { kind: 'later', at: go.dueAt } : { kind: 'due' };
}
