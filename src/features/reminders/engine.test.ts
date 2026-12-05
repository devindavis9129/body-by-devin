import { describe, expect, it } from 'vitest';
import type { Reminder, ReminderLogEntry } from '../../data';
import { dueItems, formatDays, nudgeTimes, plannedNudges, todayState } from './engine';

const base = { userId: 'u', createdAt: '', updatedAt: '', body: '', link: '/today', source: '', bugMe: true, enabled: true };
const daily = (id: string, time: string, days = [0, 1, 2, 3, 4, 5, 6]): Reminder => ({
  ...base, id, kind: 'checkin', title: id, schedule: { type: 'daily', time, days },
});
const once = (id: string, at: Date): Reminder => ({ ...base, id, kind: 'followup', title: id, schedule: { type: 'once', at: at.toISOString() } });
const logged = (reminderId: string, occurrence: string, status: ReminderLogEntry['status'], snoozeUntil: string | null = null): ReminderLogEntry => ({
  id: `${reminderId}:${occurrence}`, userId: 'u', createdAt: '', updatedAt: '2026-12-05T12:00:00Z', reminderId, occurrence, status, snoozeUntil,
});

// Saturday, Dec 5, 2026, 12:10 local time.
const now = new Date(2026, 11, 5, 12, 10);
const nag = { nagEveryMin: 15, nagMaxTimes: 4 };

describe('dueItems', () => {
  it('shows daily reminders after their time, only on picked days, oldest first', () => {
    const r = [daily('evening', '17:00'), daily('noon', '12:00'), daily('morning', '06:30'), daily('weekdays', '08:00', [1, 2, 3, 4, 5])];
    expect(dueItems(r, [], now).map((d) => d.reminder.id)).toEqual(['morning', 'noon']);
  });

  it('drops done and skipped, and hides snoozed until the snooze is up', () => {
    const r = [daily('morning', '06:30'), daily('noon', '12:00')];
    const log = [logged('morning', '2026-12-05', 'done'), logged('noon', '2026-12-05', 'snoozed', new Date(2026, 11, 5, 12, 25).toISOString())];
    expect(dueItems(r, log, now)).toEqual([]);
    expect(dueItems(r, log, new Date(2026, 11, 5, 12, 30)).map((d) => d.reminder.id)).toEqual(['noon']);
  });

  it('does not carry yesterday over, but keeps one-time reminders until handled', () => {
    const r = [daily('morning', '06:30'), once('check-back', new Date(2026, 11, 3, 9, 0))];
    const log = [logged('morning', '2026-12-04', 'done')];
    expect(dueItems(r, log, now).map((d) => d.occurrence)).toEqual(['once', '2026-12-05']);
    expect(dueItems(r, [logged('check-back', 'once', 'skipped')], now).map((d) => d.reminder.id)).toEqual(['morning']);
  });

  it('skips reminders that are turned off', () => {
    expect(dueItems([{ ...daily('morning', '06:30'), enabled: false }], [], now)).toEqual([]);
  });
});

describe('nudges', () => {
  it('nudges every N minutes up to the max when Bug me is on, once when off', () => {
    const start = new Date(2026, 11, 5, 6, 30);
    expect(nudgeTimes(start, true, nag).map((d) => d.getMinutes())).toEqual([30, 45, 0, 15]);
    expect(nudgeTimes(start, false, nag)).toHaveLength(1);
  });

  it('plans the next day of nudges, skipping done ones and restarting snoozed ones', () => {
    const r = [daily('noon', '12:00'), daily('evening', '17:00')];
    const log = [logged('noon', '2026-12-05', 'snoozed', new Date(2026, 11, 5, 13, 0).toISOString())];
    const plan = plannedNudges(r, log, nag, now, 6);
    expect(plan.map((p) => `${p.reminderId} ${p.at.getHours()}:${String(p.at.getMinutes()).padStart(2, '0')}`)).toEqual([
      'noon 13:00', 'noon 13:15', 'noon 13:30', 'noon 13:45',
      'evening 17:00', 'evening 17:15', 'evening 17:30', 'evening 17:45',
    ]);
  });

  it('stops daily nudges at midnight', () => {
    const late = daily('late', '23:40');
    const plan = plannedNudges([late], [], nag, new Date(2026, 11, 5, 23, 0), 3);
    expect(plan.map((p) => p.at.getMinutes())).toEqual([40, 55]);
  });
});

describe('labels', () => {
  it('describes days and today\'s state', () => {
    expect(formatDays([0, 1, 2, 3, 4, 5, 6])).toBe('Every day');
    expect(formatDays([5, 1, 2, 3, 4])).toBe('Weekdays');
    expect(formatDays([1, 3])).toBe('Mon, Wed');
    expect(todayState(daily('evening', '17:00'), [], now).kind).toBe('later');
    expect(todayState(daily('noon', '12:00'), [], now).kind).toBe('due');
    expect(todayState(daily('noon', '12:00', [1]), [], now).kind).toBe('not-today');
  });
});
